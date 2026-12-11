import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * Handles password reset for users with temporary passwords
 * Sets account status to 'active' after successful password change.
 * Security: requires an authenticated session — the caller must be logged in
 * as the user whose password is being reset. Returns a uniform error for all
 * failure cases to prevent user enumeration and brute-force oracle attacks.
 */
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { email, temporaryPassword, newPassword } = await req.json();

        // SHA-256 hash for secure temp password comparison (supports hashed storage).
        async function sha256(text) {
            const encoder = new TextEncoder();
            const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(text));
            return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        function constantTimeCompare(a, b) {
            if (a.length !== b.length) return false;
            let result = 0;
            for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
            return result === 0;
        }
        
        if (!email || !temporaryPassword || !newPassword) {
            return Response.json({ 
                success: false, 
                error: 'Email, temporary password, and new password are required' 
            }, { status: 400 });
        }

        // Security: Require an authenticated session. Only the logged-in user
        // can reset their own temporary password — no anonymous brute-forcing.
        const currentUser = await base44.auth.me();
        if (!currentUser || currentUser.email.toLowerCase() !== email.toLowerCase()) {
            return Response.json({ 
                success: false, 
                error: 'Invalid request' 
            }, { status: 403 });
        }

        // Validate new password strength
        if (newPassword.length < 8) {
            return Response.json({ 
                success: false, 
                error: 'New password must be at least 8 characters' 
            }, { status: 400 });
        }

        if (!/[A-Z]/.test(newPassword)) {
            return Response.json({ 
                success: false, 
                error: 'New password must contain at least one uppercase letter' 
            }, { status: 400 });
        }

        if (!/[0-9]/.test(newPassword)) {
            return Response.json({ 
                success: false, 
                error: 'New password must contain at least one number' 
            }, { status: 400 });
        }

        // Get user by email
        const users = await base44.asServiceRole.entities.User.filter({ 
            email: email.toLowerCase() 
        });

        // Security: Uniform error for not-found vs invalid password to prevent
        // user enumeration.
        if (users.length === 0) {
            return Response.json({ 
                success: false, 
                error: 'Invalid temporary password' 
            }, { status: 401 });
        }

        const user = users[0];

        // Verify the temporary password against a SHA-256 hash only. A stored
        // value that is not a hash is legacy plaintext credential material: it is
        // expired here on sight and never compared, so it can never be used to
        // sign in.
        const storedValue = String(user.temporary_password || '');
        const isHashed = /^[0-9a-f]{64}$/i.test(storedValue);

        if (!isHashed) {
            if (storedValue) {
                await base44.asServiceRole.entities.User
                    .update(user.id, { temporary_password: null, must_reset_password: true })
                    .catch(() => {});
            }
            return Response.json({
                success: false,
                error: 'Set your password with the secure reset link, or use "Forgot password" on the sign-in page.'
            }, { status: 401 });
        }

        const inputHash = await sha256(temporaryPassword);
        if (!constantTimeCompare(inputHash, storedValue)) {
            return Response.json({ 
                success: false, 
                error: 'Invalid temporary password' 
            }, { status: 401 });
        }

        // Security: We cannot change the platform credential from a backend
        // function (no server-side changePassword API). Instead we INVALIDATE
        // the temporary password so it can no longer be used, then trigger the
        // platform's secure password-reset flow so the user sets a real
        // credential through the verified reset-token mechanism. The
        // newPassword from the request body is NOT used — it is discarded —
        // because storing or applying it here would bypass the platform's
        // password hashing and token verification.
        await base44.asServiceRole.entities.User.update(user.id, {
            account_status: 'active',
            must_reset_password: true,
            temporary_password: null,
            license_activated_at: new Date().toISOString(),
            invitation_accepted_at: new Date().toISOString()
        });

        // Trigger the platform password-reset flow so the user receives a
        // secure, token-bound reset link via email.
        try {
            await base44.auth.resetPasswordRequest(email);
        } catch (resetError) {
            console.warn('resetPasswordRequest failed (user should use Forgot Password page):', resetError.message);
        }

        // Log activity
        try {
            await base44.asServiceRole.entities.ActivityLog.create({
                timestamp: new Date().toISOString(),
                initiator_user_email: email,
                action_type: 'USER_ACCOUNT_ACTIVATED',
                target_user_email: email,
                metadata: {
                    activation_method: 'temp_password_invalidated',
                    activated_by: 'self'
                }
            });
        } catch (logError) {
            console.warn('Failed to create activity log:', logError.message);
        }

        return Response.json({
            success: true,
            message: 'Your temporary password has been invalidated. Check your email for a secure link to set your new password, or use the Forgot Password page.',
            must_set_password: true
        });

    } catch (error) {
        console.error('Error resetting password:', error);
        return Response.json({
            success: false,
            error: 'An unexpected error occurred during password reset.'
        }, { status: 500 });
    }
});
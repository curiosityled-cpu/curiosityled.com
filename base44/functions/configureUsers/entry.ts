import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { setUserClient, resolvePartnerClientIds } from '../../shared/tenantContext.ts';

/**
 * Configures existing users with profile data (app_role, department, manager, etc.)
 * This is for users that have already been invited via the dashboard.
 */
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const currentUser = await base44.auth.me();
        
        if (!currentUser) {
            return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        // Only admins can configure users
        const allowedRoles = ['Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'];
        if (!allowedRoles.includes(currentUser.app_role)) {
            return Response.json({ 
                success: false, 
                error: 'Forbidden - Only administrators can configure users' 
            }, { status: 403 });
        }

        const isPlatformAdmin = currentUser.app_role === 'Platform Admin';

        // Roles that a client-level admin (Admin Level 2) may assign — never
        // platform-level or partner-level roles. Super Administrators may assign
        // up to their own level. Platform Admin is unrestricted.
        const adminLevel2Assignable = [
            'User Level 1', 'User Level 2', 'Analyst', 'HRBP',
            'Admin Level 1', 'Leadership Coach', 'Consultant'
        ];
        const superAdminAssignable = [
            ...adminLevel2Assignable, 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator'
        ];

        function getAssignableRoles(callerRole) {
            if (callerRole === 'Platform Admin') return null; // unrestricted
            if (callerRole === 'Super Administrator') return superAdminAssignable;
            return adminLevel2Assignable; // Admin Level 2, Partner BA
        }

        const { users } = await req.json();
        
        if (!users || !Array.isArray(users)) {
            return Response.json({ 
                success: false, 
                error: 'Request must include "users" array' 
            }, { status: 400 });
        }

        // Get existing users
        const existingUsers = await base44.asServiceRole.entities.User.list('-created_date', 10000);
        const existingUsersByEmail = new Map(
            (existingUsers || [])
                .filter(u => u.email)
                .map(u => [u.email.toLowerCase(), u])
        );

        const results = {
            updated: [],
            failed: [],
            notFound: []
        };

        for (const userData of users) {
            try {
                const emailStr = userData.email ? String(userData.email).trim().toLowerCase() : '';
                if (!emailStr) {
                    results.failed.push({ user: userData, reason: 'Missing email' });
                    continue;
                }

                const existingUser = existingUsersByEmail.get(emailStr);
                if (!existingUser) {
                    results.notFound.push({ user: userData, reason: 'User not found in system' });
                    continue;
                }

                // Security: Tenant scoping — non-Platform-Admins can only
                // configure users within their own client (or partner-managed
                // clients for Partner Business Administrators).
                if (!isPlatformAdmin) {
                    const isPartnerBA = currentUser.app_role === 'Partner Business Administrator';
                    // Security: the partner portfolio is derived from Client.partner_id,
                    // never from the self-editable partner_client_ids profile field.
                    const callerClientIds = isPartnerBA
                        ? await resolvePartnerClientIds(base44, currentUser)
                        : [currentUser.client_id];
                    if (!callerClientIds.includes(existingUser.client_id)) {
                        results.failed.push({ user: userData, reason: 'Cross-tenant update denied' });
                        continue;
                    }
                }

                // Security: Restrict which app_role values this caller may assign.
                const assignableRoles = getAssignableRoles(currentUser.app_role);
                if (userData.app_role && assignableRoles && !assignableRoles.includes(userData.app_role)) {
                    results.failed.push({ user: userData, reason: `Not permitted to assign role: ${userData.app_role}` });
                    continue;
                }

                // Security: Non-Platform-Admins cannot change client_id or partner_id
                // (cross-tenant reassignment).
                if (!isPlatformAdmin) {
                    if (userData.client_id !== undefined && userData.client_id !== existingUser.client_id) {
                        results.failed.push({ user: userData, reason: 'Cross-tenant client_id change denied' });
                        continue;
                    }
                    if (userData.partner_id !== undefined && userData.partner_id !== existingUser.partner_id) {
                        results.failed.push({ user: userData, reason: 'partner_id change denied' });
                        continue;
                    }
                }

                // Build update data - include all fields that are provided
                // Note: full_name is a built-in field but should be updateable via service role
                const updateData = {};
                
                if (userData.full_name) updateData.full_name = String(userData.full_name).trim();
                if (userData.app_role) updateData.app_role = String(userData.app_role).trim();
                if (userData.current_role) updateData.current_role = String(userData.current_role).trim();
                if (userData.department) updateData.department = String(userData.department).trim();
                if (userData.sector) updateData.sector = String(userData.sector).trim();
                if (userData.manager_email) updateData.manager_email = String(userData.manager_email).trim().toLowerCase();
                if (userData.start_date) updateData.start_date = String(userData.start_date).trim();
                // client_id is applied separately, below, through the shared
                // helper — it has to land in data.client_id too, or the person's
                // access rules keep the tenant they were moved out of.
                const newClientId = userData.client_id !== undefined ? (userData.client_id || null) : null;
                if (userData.partner_id !== undefined) updateData.partner_id = userData.partner_id || null;

                // Security: Validate custom_role_id against platform-permission
                // restrictions — same check as assignAddonRole. Non-Platform-Admins
                // must not assign add-on roles with platform-level privileges.
                if (userData.custom_role_id !== undefined && userData.custom_role_id && !isPlatformAdmin) {
                    const customRoles = await base44.asServiceRole.entities.CustomRole.filter({ id: userData.custom_role_id });
                    if (customRoles.length > 0) {
                        const role = customRoles[0];
                        const PLATFORM_PERMISSIONS = [
                            'users.impersonate', 'billing.manage', 'platform.admin',
                            'users.delete', 'clients.delete', 'security.manage'
                        ];
                        const rolePerms = role.permissions || [];
                        const hasPlatformPerm = rolePerms.some(p =>
                            PLATFORM_PERMISSIONS.includes(p) ||
                            (typeof p === 'string' && (p.startsWith('platform.') || p.startsWith('users.impersonate') || p === 'billing.manage'))
                        );
                        if (hasPlatformPerm) {
                            results.failed.push({ user: userData, reason: 'Only Platform Admins may assign add-on roles with platform-level privileges.' });
                            continue;
                        }
                    }
                }

                if (userData.custom_role_id !== undefined) updateData.custom_role_id = userData.custom_role_id || null;

                console.log(`Updating user ${emailStr} with data:`, JSON.stringify(updateData));
                console.log(`Existing user full_name: "${existingUser.full_name}", new full_name: "${updateData.full_name}"`);

                // Update the user
                await base44.asServiceRole.entities.User.update(existingUser.id, updateData);

                if (userData.client_id !== undefined) {
                    await setUserClient(base44, existingUser.id, newClientId);
                }
                
                // Verify the update worked
                const verifyUser = await base44.asServiceRole.entities.User.filter({ email: emailStr }, '-created_date', 1);
                if (verifyUser && verifyUser.length > 0) {
                    console.log(`After update - full_name is now: "${verifyUser[0].full_name}"`);
                }
                
                results.updated.push({ email: emailStr, id: existingUser.id, full_name_attempted: updateData.full_name });

            } catch (updateError) {
                console.error(`Failed to update ${userData.email}:`, updateError.message);
                results.failed.push({ user: userData, reason: updateError.message });
            }
        }

        return Response.json({
            success: true,
            updated: results.updated,
            failed: results.failed,
            notFound: results.notFound,
            summary: {
                total: users.length,
                updated: results.updated.length,
                failed: results.failed.length,
                notFound: results.notFound.length
            }
        });

    } catch (error) {
        console.error('Configure users failed:', error);
        return Response.json({ 
            success: false, 
            error: error.message 
        }, { status: 500 });
    }
});
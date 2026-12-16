import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveUserScope, attachPartnerClientIds, isUserInScope } from '../../shared/userScope.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions
    const allowedRoles = ['Admin Level 2', 'Super Administrator', 'Platform Admin', 'Partner Business Administrator'];
    if (!allowedRoles.includes(user.app_role)) {
      return Response.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const scope = resolveUserScope(user);
    if (scope.role === 'Partner Business Administrator') {
      const clients = await base44.asServiceRole.entities.Client.list();
      attachPartnerClientIds(scope, clients);
    }

    const { userId, expirationDate, accountType, notifyUser = true } = await req.json();

    if (!userId) {
      return Response.json({ error: 'userId is required' }, { status: 400 });
    }

    // Get target user — only a well-formed id can be queried; any other value is
    // simply not a user, as the per-record lookup decided before.
    const targetUserRecords = /^[0-9a-f]{24}$/i.test(String(userId))
      ? await base44.asServiceRole.entities.User.filter({ id: userId })
      : [];
    const targetUser = targetUserRecords[0];

    if (!targetUser) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Security: Tenant scoping — target must be in caller's scope
    if (!isUserInScope(targetUser, scope)) {
      return Response.json({ error: 'Access denied — user not in your organization' }, { status: 403 });
    }

    // Validate expiration date if provided
    if (expirationDate) {
      const expDate = new Date(expirationDate);
      if (expDate <= new Date()) {
        return Response.json({ error: 'Expiration date must be in the future' }, { status: 400 });
      }
    }

    // Update user
    const updateData = {};
    if (expirationDate !== undefined) {
      updateData.account_expires_at = expirationDate;
    }
    if (accountType) {
      updateData.account_type = accountType;
    }

    await base44.asServiceRole.entities.User.update(userId, updateData);

    // Send notification email if requested
    if (notifyUser && expirationDate) {
      const expDate = new Date(expirationDate);
      const formattedDate = expDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      await base44.asServiceRole.integrations.Core.SendEmail({
        from_name: 'Curiosity Led',
        to: targetUser.email,
        subject: 'Account Access Notice',
        body: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #0202ff;">Account Access Information</h2>
                <p>Hi ${targetUser.full_name},</p>
                <p>This is to inform you that your account access will expire on <strong>${formattedDate}</strong>.</p>
                <p>If you need to extend your access, please contact your administrator.</p>
                <p style="margin-top: 30px;">Thank you,<br>Curiosity Led Team</p>
              </div>
            </body>
          </html>
        `
      });
    }

    // Log activity
    await base44.asServiceRole.entities.ActivityLog.create({
      timestamp: new Date().toISOString(),
      initiator_user_email: user.email,
      action_type: 'USER_ACCOUNT_UPDATED',
      target_user_email: targetUser.email,
      client_id: targetUser.client_id,
      old_value: targetUser.account_expires_at || 'No expiration',
      new_value: expirationDate || 'No expiration',
      metadata: {
        account_type: accountType,
        notification_sent: notifyUser
      }
    });

    return Response.json({
      success: true,
      message: 'Account expiration updated successfully',
      userId,
      expirationDate,
      accountType
    });

  } catch (error) {
    console.error('Error setting account expiration:', error);
    return Response.json({
      error: 'Failed to set account expiration',
      details: error.message
    }, { status: 500 });
  }
});
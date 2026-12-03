import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveUserScope, attachPartnerClientIds, isUserInScope } from '../../shared/userScope.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me();

    if (!currentUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can export security logs
    if (!['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 2'].includes(currentUser.app_role)) {
      return Response.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const scope = resolveUserScope(currentUser);
    if (scope.role === 'Partner Business Administrator') {
      const clients = await base44.asServiceRole.entities.Client.list();
      attachPartnerClientIds(scope, clients);
    }

    const { userEmail, startDate, endDate, includeLoginHistory = true, includeActivityLog = true } = await req.json();

    const auditData = {
      generated_at: new Date().toISOString(),
      generated_by: currentUser.email,
      target_user: userEmail,
      date_range: { start: startDate, end: endDate }
    };

    // Build filters
    const dateFilter = {};
    if (startDate) {
      dateFilter.$gte = startDate;
    }
    if (endDate) {
      dateFilter.$lte = endDate;
    }

    // Resolve and authorize the target BEFORE reading any of their telemetry.
    // The tenant check has to gate the data itself, not just the profile block,
    // or a foreign email would still yield that person's login and activity logs.
    const allUsers = await base44.asServiceRole.entities.User.list();
    const targetUser = allUsers.find(u => u.email === userEmail);
    if (!targetUser) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }
    if (!isUserInScope(targetUser, scope)) {
      return Response.json({ error: 'Forbidden — user not in your organization.' }, { status: 403 });
    }
    auditData.user_info = {
      email: targetUser.email,
      full_name: targetUser.full_name,
      app_role: targetUser.app_role,
      account_status: targetUser.account_status || 'active',
      failed_login_attempts: targetUser.failed_login_attempts || 0,
      created_date: targetUser.created_date,
      last_login_date: targetUser.last_login_date
    };

    // Fetch login history
    if (includeLoginHistory) {
      const allLoginHistory = await base44.asServiceRole.entities.LoginHistory.list('-login_timestamp');
      let loginHistory = allLoginHistory.filter(l => l.user_email === userEmail);

      // Apply date filtering if specified
      if (startDate || endDate) {
        loginHistory = loginHistory.filter(l => {
          const timestamp = new Date(l.login_timestamp);
          if (startDate && timestamp < new Date(startDate)) return false;
          if (endDate && timestamp > new Date(endDate)) return false;
          return true;
        });
      }

      loginHistory = loginHistory.slice(0, 1000);

      auditData.login_history = {
        total_attempts: loginHistory.length,
        successful: loginHistory.filter(l => l.status === 'success').length,
        failed: loginHistory.filter(l => l.status === 'failed').length,
        locked: loginHistory.filter(l => l.status === 'locked').length,
        records: loginHistory
      };
    }

    // Fetch activity logs
    if (includeActivityLog) {
      const allActivityLogs = await base44.asServiceRole.entities.ActivityLog.list('-timestamp');
      let activityLogs = allActivityLogs.filter(l => 
        l.initiator_user_email === userEmail || l.target_user_email === userEmail
      );

      // Apply date filtering if specified
      if (startDate || endDate) {
        activityLogs = activityLogs.filter(l => {
          const timestamp = new Date(l.timestamp);
          if (startDate && timestamp < new Date(startDate)) return false;
          if (endDate && timestamp > new Date(endDate)) return false;
          return true;
        });
      }

      activityLogs = activityLogs.slice(0, 1000);

      auditData.activity_log = {
        total_activities: activityLogs.length,
        records: activityLogs
      };
    }

    return Response.json({
      success: true,
      audit_data: auditData
    });
  } catch (error) {
    console.error('Error exporting security audit log:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
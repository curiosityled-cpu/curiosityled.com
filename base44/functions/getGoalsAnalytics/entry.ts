import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { resolveActiveClient } from '../../shared/tenantContext.ts';

// Recursive function to get all subordinates up to maxDepth
function getAllSubordinateEmails(managerEmail, allUsers, maxDepth = 50, currentDepth = 0, visited = new Set()) {
  if (currentDepth >= maxDepth || visited.has(managerEmail)) {
    return [];
  }
  
  visited.add(managerEmail);
  
  // Find direct reports
  const directReports = allUsers.filter(u => u.manager_email === managerEmail);
  const allSubordinates = [...directReports];
  
  // Recursively get reports of reports
  for (const report of directReports) {
    const nestedReports = getAllSubordinateEmails(report.email, allUsers, maxDepth, currentDepth + 1, visited);
    allSubordinates.push(...nestedReports);
  }
  
  return allSubordinates;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Tenant comes from the server resolver (selected client, else the caller's
    // home client), never from a membership field that may be stale.
    const callerClientId = (await resolveActiveClient(base44, user)).client_id;

    // Allow Platform Admin, Super Admin, Admin roles, User Level 2, User Level 3, Analyst, and Partner Business Administrator
    const allowedRoles = ['Platform Admin', 'Super Administrator', 'Analyst', 'Partner Business Administrator', 'Admin Level 1', 'Admin Level 2', 'User Level 2', 'User Level 3'];
    if (!allowedRoles.includes(user.app_role)) {
      return Response.json({ 
        success: false, 
        error: 'Insufficient permissions' 
      }, { status: 403 });
    }

    // Fail-closed: non-Platform-Admin roles (except User Level 2 which uses
    // subordinate hierarchy) must have a resolvable tenant scope to prevent
    // cross-tenant goal aggregate exposure.
    if (user.app_role !== 'Platform Admin' && user.app_role !== 'User Level 2' && !callerClientId) {
      return Response.json({ success: false, error: 'Tenant scope required — client_id not configured for your account' }, { status: 403 });
    }

    // Fetch all data
    const [allUsers, allGoals] = await Promise.all([
      base44.asServiceRole.entities.User.list(),
      base44.asServiceRole.entities.Goal.list()
    ]);

    // Determine scope
    let scopedUsers = allUsers;
    let scopeLabel = 'Platform';

    if (user.app_role === 'User Level 2') {
      // Manager - walk the hierarchy inside the caller's own tenant only, so a
      // cross-tenant manager_email edge cannot pull in another organisation's goals.
      const tenantUsers = allUsers.filter(u =>
        callerClientId
          ? (u.client_id ?? u?.data?.client_id ?? null) === callerClientId
          : u.email === user.email
      );
      const subordinates = getAllSubordinateEmails(user.email, tenantUsers, 50);
      const teamEmails = new Set([user.email, ...subordinates.map(u => u.email)]);
      scopedUsers = tenantUsers.filter(u => teamEmails.has(u.email));
      scopeLabel = `${user.full_name || 'Manager'}'s Team`;
    } else if (user.app_role === 'User Level 3' || user.app_role === 'Analyst') {
      // Org Leader or Analyst - filter by client
      if (callerClientId) {
        scopedUsers = allUsers.filter(u => u.client_id === callerClientId);
        scopeLabel = 'Organization';
      }
    } else if (user.app_role === 'Admin Level 1' || user.app_role === 'Admin Level 2') {
      // Program Admin or HR Admin - filter by client
      if (callerClientId) {
        scopedUsers = allUsers.filter(u => u.client_id === callerClientId);
        scopeLabel = 'Organization';
      }
    } else if (user.app_role === 'Super Administrator' || user.app_role === 'Partner Business Administrator') {
      // Super Admin or Partner - filter by client or partner clients
      if (callerClientId) {
        scopedUsers = allUsers.filter(u => u.client_id === callerClientId);
        scopeLabel = 'Organization';
      }
    }
    // Platform Admin sees all data by default

    // Filter goals to scoped users
    const scopedUserEmails = new Set(scopedUsers.map(u => u.email));
    const scopedGoals = allGoals.filter(g => scopedUserEmails.has(g.created_by));

    // Calculate analytics
    const analytics = {
      scopeLabel,
      totalGoals: scopedGoals.length,
      completedGoals: scopedGoals.filter(g => g.status === 'completed').length,
      activeGoals: scopedGoals.filter(g => g.status === 'active').length,
      overdueGoals: scopedGoals.filter(g => g.status === 'overdue').length,
      atRiskGoals: scopedGoals.filter(g => g.status === 'at_risk').length,
      // ... additional metrics
    };

    return Response.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('Error in getGoalsAnalytics:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});
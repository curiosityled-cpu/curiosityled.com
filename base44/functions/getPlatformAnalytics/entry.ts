import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { listAll } from '../../shared/listAll.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Authenticate and authorize
    const user = await base44.auth.me();

    // Tenant comes from the server resolver (selected client, else the caller's
    // home client), never from a membership field that may be stale.
    const callerClientId = user ? (await resolveActiveClient(base44, user)).client_id : null;
    
    if (!user) {
      return Response.json({ 
        success: false, 
        error: 'Unauthorized - Authentication required' 
      }, { status: 401 });
    }

    // Allow Platform Admin, Super Administrator, Partner Business Administrator, Admin Level 1, Admin Level 2
    const allowedRoles = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 1', 'Admin Level 2'];
    if (!allowedRoles.includes(user.app_role)) {
      return Response.json({ 
        success: false, 
        error: 'Unauthorized - Insufficient permissions',
        details: 'This endpoint requires admin privileges'
      }, { status: 403 });
    }

    console.log('Fetching platform analytics for:', user.email, user.app_role);

    // Helper function to safely fetch with timeout
    const fetchWithTimeout = async (promise, timeoutMs = 10000, entityName = 'data') => {
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error(`Timeout fetching ${entityName}`)), timeoutMs)
      );
      
      try {
        return await Promise.race([promise, timeoutPromise]);
      } catch (error) {
        console.error(`Error fetching ${entityName}:`, error.message);
        return [];
      }
    };

    // Fetch all data with individual error handling and timeouts
    console.log('Starting data fetch...');
    
    const [
      users,
      clients,
      assessments,
      goals,
      assignedLearning,
      programs,
      activityLogs
    ] = await Promise.all([
      fetchWithTimeout(
        base44.asServiceRole.entities.User.list(),
        10000,
        'Users'
      ),
      fetchWithTimeout(
        listAll(base44.asServiceRole.entities.Client),
        10000,
        'Clients'
      ),
      fetchWithTimeout(
        listAll(base44.asServiceRole.entities.Assessment),
        10000,
        'Assessments'
      ),
      fetchWithTimeout(
        listAll(base44.asServiceRole.entities.Goal),
        10000,
        'Goals'
      ),
      fetchWithTimeout(
        listAll(base44.asServiceRole.entities.AssignedLearning),
        10000,
        'Assigned Learning'
      ),
      fetchWithTimeout(
        listAll(base44.asServiceRole.entities.Program),
        10000,
        'Programs'
      ),
      fetchWithTimeout(
        base44.asServiceRole.entities.ActivityLog.list('-timestamp', 100),
        10000,
        'Activity Logs'
      )
    ]);

    // Apply role-based scoping
    let scopedUsers = Array.isArray(users) ? users : [];
    let scopedClients = Array.isArray(clients) ? clients : [];
    let scopedAssessments = Array.isArray(assessments) ? assessments : [];
    let scopedGoals = Array.isArray(goals) ? goals : [];
    let scopedLearning = Array.isArray(assignedLearning) ? assignedLearning : [];
    let scopedPrograms = Array.isArray(programs) ? programs : [];

    // Fail closed: tenant-scoped roles MUST have a tenant identifier.
    // Without this guard, a client-less admin receives the full platform dataset.
    if (user.app_role === 'Platform Admin') {
      // Platform Admin sees all data — no scoping
    } else if (user.app_role === 'Super Administrator' || user.app_role === 'Admin Level 1' || user.app_role === 'Admin Level 2') {
      if (!callerClientId) {
        return Response.json({ success: false, error: 'Access denied — tenant membership required' }, { status: 403 });
      }
      scopedClients = scopedClients.filter(c => c.id === callerClientId);
      scopedUsers = scopedUsers.filter(u => u.client_id === callerClientId);
      const userEmails = new Set(scopedUsers.map(u => u.email));
      scopedAssessments = scopedAssessments.filter(a => userEmails.has(a.email));
      scopedGoals = scopedGoals.filter(g => userEmails.has(g.created_by));
      scopedLearning = scopedLearning.filter(l => userEmails.has(l.user_email));
      scopedPrograms = scopedPrograms.filter(p => p.client_id === callerClientId);
    } else if (user.app_role === 'Partner Business Administrator') {
      if (!user.partner_id) {
        return Response.json({ success: false, error: 'Access denied — partner membership required' }, { status: 403 });
      }
      scopedClients = scopedClients.filter(c => c.partner_id === user.partner_id);
      const clientIds = new Set(scopedClients.map(c => c.id));
      scopedUsers = scopedUsers.filter(u => clientIds.has(u.client_id));
      const userEmails = new Set(scopedUsers.map(u => u.email));
      scopedAssessments = scopedAssessments.filter(a => userEmails.has(a.email));
      scopedGoals = scopedGoals.filter(g => userEmails.has(g.created_by));
      scopedLearning = scopedLearning.filter(l => userEmails.has(l.user_email));
      scopedPrograms = scopedPrograms.filter(p => clientIds.has(p.client_id));
    }

    console.log('Data fetched successfully:', {
      users: users?.length || 0,
      clients: clients?.length || 0,
      assessments: assessments?.length || 0,
      goals: goals?.length || 0,
      assignedLearning: assignedLearning?.length || 0,
      programs: programs?.length || 0,
      activityLogs: activityLogs?.length || 0
    });

    // Security: Strip credential fields before returning — temporary
    // passwords and reset tokens must never be exposed to mid-tier admins.
    const SENSITIVE_FIELDS = ['temporary_password', 'must_reset_password', 'password_hash', 'reset_token'];
    const safeUsers = scopedUsers.map(u => {
      const safe = { ...u };
      for (const f of SENSITIVE_FIELDS) delete safe[f];
      return safe;
    });

    // Return the scoped data
    return Response.json({
      success: true,
      data: {
        users: safeUsers,
        organizations: scopedClients,
        assessments: scopedAssessments,
        goals: scopedGoals,
        assignedLearning: scopedLearning,
        programs: scopedPrograms,
        activityLogs: Array.isArray(activityLogs) ? activityLogs : []
      }
    });

  } catch (error) {
    console.error('Error in getPlatformAnalytics:', error);
    
    // Return a structured error response
    return Response.json({
      success: false,
      error: 'Failed to fetch platform analytics',
      data: {
        users: [],
        organizations: [],
        assessments: [],
        goals: [],
        assignedLearning: [],
        programs: [],
        activityLogs: []
      }
    }, { status: 500 });
  }
});
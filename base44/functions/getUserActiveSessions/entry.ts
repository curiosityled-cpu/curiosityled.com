import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveUserScope, isUserInScope } from '../../shared/userScope.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me();

    if (!currentUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userEmail } = await req.json();

    if (!userEmail) {
      return Response.json({ error: 'userEmail is required' }, { status: 400 });
    }

    // Check authorization
    const isAdmin = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 2'].includes(currentUser.app_role);
    
    if (!isAdmin && currentUser.email !== userEmail) {
      return Response.json({ error: 'Forbidden: Cannot view other users sessions' }, { status: 403 });
    }

    // Tenant scoping: admins can only view users within their own tenant/partner scope
    if (isAdmin && currentUser.app_role !== 'Platform Admin') {
      const scope = resolveUserScope(currentUser);
      const targetUsers = await base44.asServiceRole.entities.User.filter({ email: userEmail }).catch(() => []);
      if (targetUsers.length === 0 || !isUserInScope(targetUsers[0], scope)) {
        return Response.json({ error: 'Forbidden: Target user is outside your tenant scope' }, { status: 403 });
      }
    }

    // Fetch this user's active sessions — the owner and the active flag are part
    // of the read, so no other session is loaded. The count is its own number,
    // not the length of the returned page.
    const sessionQuery = { user_email: userEmail, is_active: true };
    const [activeSessions, sessionCount] = await Promise.all([
      base44.asServiceRole.entities.ActiveSession.filter(sessionQuery, '-last_activity'),
      base44.asServiceRole.entities.ActiveSession.count(sessionQuery)
    ]);

    // Calculate session durations
    const sessionsWithDuration = activeSessions.map(session => {
      const startTime = new Date(session.started_at);
      const lastActivity = new Date(session.last_activity);
      const durationMinutes = Math.floor((lastActivity - startTime) / (1000 * 60));
      
      return {
        ...session,
        duration_minutes: durationMinutes,
        is_current: false // Will be determined client-side if needed
      };
    });

    return Response.json({
      success: true,
      sessions: sessionsWithDuration,
      count: sessionCount
    });
  } catch (error) {
    console.error('Error fetching active sessions:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
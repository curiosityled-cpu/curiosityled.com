import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me();

    if (!currentUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check authorization
    const allowedRoles = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 2'];
    if (!allowedRoles.includes(currentUser.app_role)) {
      return Response.json({ error: 'Unauthorized - Admin access required' }, { status: 403 });
    }

    const { userId } = await req.json();

    if (!userId) {
      return Response.json({ error: 'userId is required' }, { status: 400 });
    }

    // Get user using service role
    const users = await base44.asServiceRole.entities.User.filter({ id: userId });

    if (users.length === 0) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    const targetUser = users[0];

    // Apply role-based access control — fail closed when tenant scope is missing.
    if (currentUser.app_role === 'Super Administrator') {
      if (!currentUser.client_id) {
        return Response.json({ error: 'Access denied — tenant membership required' }, { status: 403 });
      }
      if (targetUser.client_id !== currentUser.client_id) {
        return Response.json({ error: 'Access denied - User not in your organization' }, { status: 403 });
      }
    } else if (currentUser.app_role === 'Partner Business Administrator') {
      if (!currentUser.partner_id) {
        return Response.json({ error: 'Access denied — partner scope required' }, { status: 403 });
      }
      const allClients = await base44.asServiceRole.entities.Client.list();
      const partnerClientIds = allClients
        .filter(c => c.partner_id === currentUser.partner_id)
        .map(c => c.id);
      if (!partnerClientIds.includes(targetUser.client_id)) {
        return Response.json({ error: 'Access denied - User not in your partner clients' }, { status: 403 });
      }
    } else if (currentUser.app_role === 'Admin Level 2') {
      if (!currentUser.client_id) {
        return Response.json({ error: 'Access denied — tenant membership required' }, { status: 403 });
      }
      if (targetUser.client_id !== currentUser.client_id) {
        return Response.json({ error: 'Access denied - User not in your organization' }, { status: 403 });
      }
    }

    // Security: Strip credential-related fields from the user record.
    const SENSITIVE_FIELDS = ['temporary_password', 'must_reset_password', 'password_hash', 'reset_token'];
    const safeUser = { ...targetUser };
    for (const field of SENSITIVE_FIELDS) delete safeUser[field];

    // Their customer assignments, so the editor can show what is already saved.
    const assignments = await base44.asServiceRole.entities.EmployeeAssignment.filter({
      employee_email: targetUser.email,
      employee_type: 'app_user'
    });

    return Response.json({
      success: true,
      user: safeUser,
      assignments: assignments || []
    });

  } catch (error) {
    console.error('Error getting user:', error);
    return Response.json({
      success: false,
      error: 'Failed to get user.'
    }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveActiveClient } from '../../shared/tenantContext.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const { user_email, points_amount, transaction_type, given_by_email, related_entity_type, related_entity_id, reason, client_id, internal_secret } = body;

    // Trust boundary: only a trusted internal caller (shared secret) or an
    // authenticated admin may award points. Unauthenticated external calls are rejected.
    const internalSecret = Deno.env.get('INTERNAL_FUNCTION_SECRET');
    const isInternal = !!(internalSecret && internal_secret && internal_secret === internalSecret);

    let caller = null;
    if (!isInternal) {
      caller = await base44.auth.me().catch(() => null);
      const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Admin Level 1', 'Admin Level 2'];
      if (!caller || !ADMIN_ROLES.includes(caller.app_role)) {
        return Response.json({ error: 'Forbidden - authenticated admin access required' }, { status: 403 });
      }
    }

    if (!user_email || points_amount === undefined || !transaction_type) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const users = await base44.asServiceRole.entities.User.filter({ email: user_email });
    if (!users.length) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }
    const user = users[0];

    // Security: For non-Platform-Admin callers, verify the target user is in
    // the caller's tenant/partner scope before writing points.
    let callerClientId = null;
    if (caller && caller.app_role !== 'Platform Admin') {
      const tenant = await resolveActiveClient(base44, caller);
      callerClientId = tenant.client_id || null;
      if (caller.app_role === 'Partner Business Administrator' && caller.partner_id) {
        const partnerClients = await base44.asServiceRole.entities.Client.filter({ partner_id: caller.partner_id }, undefined, 5000);
        const partnerClientIds = partnerClients.map(c => c.id);
        if (!partnerClientIds.includes(user.client_id)) {
          return Response.json({ error: 'Forbidden — target user is outside your partner scope' }, { status: 403 });
        }
      } else if (user.client_id !== callerClientId) {
        return Response.json({ error: 'Forbidden — target user is outside your tenant' }, { status: 403 });
      }
    }

    const transaction = await base44.asServiceRole.entities.PointTransaction.create({
      user_email,
      points_amount,
      transaction_type,
      given_by_email: given_by_email || 'system',
      related_entity_type,
      related_entity_id,
      reason,
      // An authenticated caller can never stamp a transaction into another
      // tenant: their resolved client wins over the request body.
      client_id: (isInternal ? client_id : callerClientId) || user.client_id
    });

    const currentPoints = user.total_points || 0;
    const newTotalPoints = currentPoints + points_amount;
    
    await base44.asServiceRole.entities.User.update(user.id, {
      total_points: newTotalPoints
    });

    const levelCheck = await base44.asServiceRole.functions.invoke('checkLevelProgression', {
      user_email
    });

    return Response.json({
      success: true,
      transaction,
      new_total_points: newTotalPoints,
      level_data: levelCheck.data
    });

  } catch (error) {
    console.error('Error awarding points:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
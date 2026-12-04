import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveUserScope, isUserInScope } from '../../shared/userScope.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { goal_id } = await req.json();

    if (!goal_id) {
      return Response.json({ error: 'goal_id is required' }, { status: 400 });
    }

    // Get the goal
    const goals = await base44.asServiceRole.entities.Goal.filter({ id: goal_id });

    if (goals.length === 0) {
      return Response.json({ error: 'Goal not found' }, { status: 404 });
    }

    const goal = goals[0];

    // Idempotency: if the goal is already archived, do not re-award points.
    if (goal.status === 'archived') {
      return Response.json({
        success: true,
        goal,
        points_awarded: 0,
        already_completed: true
      });
    }

    // Authorization: only the goal owner, an assignee/member, the coach, or an admin may complete it.
    // Tenant-scoped admins may only complete goals within their own tenant.
    const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Admin Level 1', 'Admin Level 2'];
    const scope = resolveUserScope(user);
    const isAdminInScope = ADMIN_ROLES.includes(user.app_role) &&
      (scope.isPlatformAdmin || isUserInScope({ client_id: goal.client_id }, scope));
    const assignees = goal.assigned_to_emails || [];
    const memberEmails = (goal.members || []).map(m => m.user_email).filter(Boolean);
    const isAuthorized =
      goal.created_by === user.email ||
      assignees.includes(user.email) ||
      memberEmails.includes(user.email) ||
      goal.coach_email === user.email ||
      isAdminInScope;
    if (!isAuthorized) {
      return Response.json({ error: 'Forbidden - you are not authorized to complete this goal' }, { status: 403 });
    }

    // Update goal status
    await base44.asServiceRole.entities.Goal.update(goal_id, {
      status: 'archived',
      progress: 100
    });

    // Award gamification points. The goal record — and so its points_value — is
    // written by its creator, so the amount is clamped here: an earner can never
    // mint points by setting a large value on their own goal.
    const MAX_GOAL_POINTS = 500;
    const requestedPoints = Number(goal.points_value);
    const pointsToAward = Number.isFinite(requestedPoints) && requestedPoints > 0
      ? Math.min(Math.round(requestedPoints), MAX_GOAL_POINTS)
      : 200;
    try {
      await base44.asServiceRole.functions.invoke('awardPoints', {
        internal_secret: Deno.env.get('INTERNAL_FUNCTION_SECRET'),
        user_email: goal.created_by,
        points_amount: pointsToAward,
        transaction_type: 'earned_activity',
        reason: `Completed goal: ${goal.title}`,
        related_entity_type: 'Goal',
        related_entity_id: goal_id,
        client_id: goal.client_id
      });
    } catch (gamificationError) {
      console.log('Gamification award failed (non-critical):', gamificationError.message);
    }

    return Response.json({
      success: true,
      goal,
      points_awarded: pointsToAward
    });

  } catch (error) {
    console.error('Error completing goal:', error);
    return Response.json({ error: 'Failed to complete goal.' }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { journey_id } = await req.json();
    // Security: Points are always awarded to the authenticated caller —
    // client-supplied user_email is ignored to prevent points farming.
    const targetUserEmail = user.email;

    if (!journey_id) {
      return Response.json({ error: 'journey_id is required' }, { status: 400 });
    }

    // Get the journey
    const journeys = await base44.asServiceRole.entities.LearningJourney.filter({ id: journey_id });

    if (journeys.length === 0) {
      return Response.json({ error: 'Journey not found' }, { status: 404 });
    }

    const journey = journeys[0];

    // Security: the reward is for completing the journey, so the enrollment must
    // itself be complete — being enrolled is not evidence of finishing. The
    // learner's progress (all required content done) is what sets this status,
    // so a caller cannot earn points for content they never opened.
    const enrollments = await base44.asServiceRole.entities.JourneyEnrollment.filter({
      journey_id: journey_id,
      user_email: targetUserEmail,
    });
    const completedEnrollment = enrollments.find(e => e.status === 'completed');
    if (!completedEnrollment) {
      return Response.json({ error: 'This journey is not complete yet' }, { status: 403 });
    }

    // The enrollment status alone is client-writable, so completion is verified
    // against the journey's own required content — the same rule the learner's
    // progress uses. Anything still outstanding means no reward.
    const content = Array.isArray(journey.content_structure) && journey.content_structure.length
      ? journey.content_structure
      : (Array.isArray(journey.learning_items) ? journey.learning_items : []);
    const requiredIds = content
      .filter(entry => !entry?.is_optional)
      .map(entry => entry?.learning_resource_id || entry?.resource_id)
      .filter(Boolean);
    if (requiredIds.length > 0) {
      const done = new Set(
        (completedEnrollment.content_progress || [])
          .filter(row => row?.status === 'completed')
          .map(row => row?.learning_resource_id || row?.resource_id)
      );
      if (requiredIds.some(id => !done.has(id))) {
        return Response.json({ error: 'This journey is not complete yet' }, { status: 403 });
      }
    }

    // Idempotency: check if points already awarded for this journey (prevents double-awarding)
    const existingTx = await base44.asServiceRole.entities.PointTransaction.filter({
      user_email: targetUserEmail,
      related_entity_type: 'LearningJourney',
      related_entity_id: journey_id
    });
    if (existingTx.length > 0) {
      return Response.json({ success: true, already_completed: true, journey, points_awarded: 0, badge_awarded: false });
    }

    // Award gamification points
    try {
      await base44.asServiceRole.functions.invoke('awardPoints', {
        internal_secret: Deno.env.get('INTERNAL_FUNCTION_SECRET'),
        user_email: targetUserEmail,
        points_amount: journey.points_value || 300,
        transaction_type: 'earned_activity',
        reason: `Completed learning journey: ${journey.title}`,
        related_entity_type: 'LearningJourney',
        related_entity_id: journey_id,
        client_id: journey.client_id
      });
    } catch (gamificationError) {
      console.log('Gamification award failed (non-critical):', gamificationError.message);
    }

    // Award completion badge if configured
    if (journey.completion_badge_id) {
      try {
        await base44.asServiceRole.functions.invoke('awardBadge', {
          user_email: targetUserEmail,
          badge_template_id: journey.completion_badge_id,
          awarded_by_email: 'system'
        });
      } catch (badgeError) {
        console.log('Badge award failed (non-critical):', badgeError.message);
      }
    }

    return Response.json({
      success: true,
      journey,
      points_awarded: journey.points_value || 300,
      badge_awarded: !!journey.completion_badge_id
    });

  } catch (error) {
    console.error('Error completing journey:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
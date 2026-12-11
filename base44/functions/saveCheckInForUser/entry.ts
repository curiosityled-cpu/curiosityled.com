/**
 * saveCheckInForUser — creates or updates a DailyCheckIn for a target user,
 * used by the Check-In history "Add" flow to backfill a missed day for oneself
 * or a direct report.
 *
 * DailyCheckIn RLS is owner-only, so a manager cannot create/update a direct
 * report's check-in through the client SDK. This function runs as the service
 * role and authorizes the caller as either:
 *   - the target themselves (target_email === caller.email), or
 *   - the target's manager, resolved from the server-held manager link
 *     (User.data.manager_email, or ICRoster.manager_email for frontline staff).
 *
 * The self-editable `subordinate_emails` profile field is never consulted: it
 * would let any caller add a colleague's email and write their check-ins.
 *
 * Body: { target_email, check_in_date, check_in_type, scores, notes, custom_answers, questions_used }
 *   - scores: { energy, confidence, focus, load, growth } (1–5)
 *   - notes:  { energy, confidence, focus, load, growth } (strings)
 *   - custom_answers: { [question_key]: value }
 *   - questions_used: { [question_key]: question text } — the exact prompt
 *     wording shown, kept so history reads the wording used that day.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { buildAudienceSnapshot } from '../../shared/roleTargeting.ts';
import { membershipClientId } from '../../shared/tenantContext.ts';
import { resolveActingUser } from '../../shared/impersonation.ts';

Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      target_email,
      check_in_date,
      check_in_type,
      scores = {},
      notes = {},
      custom_answers,
      questions_used,
    } = body;

    if (!target_email || !check_in_date || !check_in_type) {
      return Response.json(
        { error: 'target_email, check_in_date, and check_in_type are required' },
        { status: 400 }
      );
    }
    if (!['morning', 'evening'].includes(check_in_type)) {
      return Response.json({ error: 'Invalid check_in_type' }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // While proxying, the screens show the target person but the token is still
    // the administrator's. The proxied identity is verified against an open
    // proxy session so the person's own check-in can be written as their own.
    const acting = await resolveActingUser(base44, user, body.acting_as_email);
    if (!acting) {
      return Response.json(
        { error: 'Not authorized to act as this person' },
        { status: 403 }
      );
    }

    const callerEmail = acting.email;
    const targetLower = String(target_email).toLowerCase();
    const isSelf = targetLower === callerEmail.toLowerCase();

    // ── Authorize ────────────────────────────────────────────────────────────
    if (!isSelf) {
      // `subordinate_emails` is self-editable, so it can never authorize a write
      // to someone else's record — only the server-held manager link can.
      let authorized = false;

      try {
          const allUsers = await base44.asServiceRole.entities.User.list(
            null,
            500
          );
          const target = (allUsers || []).find(
            (u) => String(u.email || '').toLowerCase() === targetLower
          );
          const mgr =
            target?.data?.manager_email || target?.manager_email || '';
          if (mgr && mgr.toLowerCase() === callerEmail.toLowerCase()) {
            authorized = true;
          }
        } catch (e) {
          console.warn('[saveCheckInForUser] manager resolve failed:', e.message);
        }

      // Frontline Staff are ICRoster records rather than users, so their manager
      // link is checked there too — a manager may backfill their own staff.
      if (!authorized) {
        try {
          const roster = await base44.asServiceRole.entities.ICRoster.filter(
            { email: target_email },
            null,
            5
          );
          const staff = (roster || []).find(
            (r) => String(r.email || '').toLowerCase() === targetLower
          );
          const mgr = String(staff?.manager_email || '').toLowerCase();
          if (mgr && mgr === callerEmail.toLowerCase()) authorized = true;
        } catch (e) {
          console.warn('[saveCheckInForUser] staff resolve failed:', e.message);
        }
      }

      if (!authorized) {
        return Response.json(
          { error: 'Not authorized to submit a check-in for this user' },
          { status: 403 }
        );
      }
    }

    // ── Find existing record for this person + date ──────────────────────────
    const serviceBase44 = base44.asServiceRole;
    let existing = null;
    try {
      const rows = await serviceBase44.entities.DailyCheckIn.filter(
        { user_email: target_email, check_in_date },
        null,
        50
      );
      existing = (rows || [])[0];
    } catch (e) {
      console.warn('[saveCheckInForUser] existing lookup failed:', e.message);
    }

    const scorePayload = {
      energy_score: scores.energy,
      energy_note: notes.energy || '',
      confidence_score: scores.confidence,
      confidence_note: notes.confidence || '',
      focus_score: scores.focus,
      focus_note: notes.focus || '',
      load_score: scores.load,
      load_note: notes.load || '',
      growth_score: scores.growth,
      growth_note: notes.growth || '',
    };
    if (questions_used && Object.keys(questions_used).length > 0) {
      scorePayload.questions_used = {
        ...(existing?.questions_used || {}),
        ...questions_used,
      };
    }
    if (custom_answers && Object.keys(custom_answers).length > 0) {
      scorePayload.custom_answers = custom_answers;
      // Snapshot the person's role profile with their answers so role-scoped
      // analytics keep their audience context over time.
      const audienceSnapshot = await buildAudienceSnapshot(
        serviceBase44,
        target_email,
        membershipClientId(acting.user) || ''
      ).catch(() => null);
      if (audienceSnapshot) scorePayload.audience_snapshot = audienceSnapshot;
    }
    const now = new Date().toISOString();
    if (check_in_type === 'morning') {
      scorePayload.morning_completed = true;
      scorePayload.morning_completed_at = now;
    } else {
      scorePayload.evening_completed = true;
      scorePayload.evening_completed_at = now;
    }

    let record;
    if (existing?.id) {
      record = await serviceBase44.entities.DailyCheckIn.update(
        existing.id,
        scorePayload
      );
    } else {
      record = await serviceBase44.entities.DailyCheckIn.create({
        user_email: target_email,
        // Stamped so the organisation's own reporting can see the day, even
        // though the record itself stays readable only by its owner.
        client_id: membershipClientId(acting.user) || undefined,
        check_in_date,
        check_in_type,
        ...scorePayload,
      });
    }

    return Response.json({ success: true, record });
  } catch (error) {
    console.error('[saveCheckInForUser] error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
/**
 * sendICCheckInCards — proactively sends a daily check-in Adaptive Card to each
 * active frontline IC (non-user) on the roster who has a Teams conversation ID.
 *
 * Invoked by a scheduled workflow (internal call) or an admin via the
 * Frontline ICs tab (authenticated). Sends the org's preset measures plus any
 * applicable custom KPI questions. ICs without a conversation ID are skipped
 * (they must message the bot once to establish a conversation).
 *
 * POST body: { client_id?, check_in_type? }  (client_id required for internal calls)
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { isInternalCall } from '../../shared/urlValidation.ts';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import {
  getICQuestions,
  questionsForIC,
  withStandardMeasures,
  buildICCheckInCard,
  buildICCheckInEmailHTML,
  getGraphToken,
  sendCardToTeams,
} from '../../shared/icCheckIn.ts';
import { loadTaxonomy } from '../../shared/roleTargeting.ts';

/** A manual send reaches the whole frontline roster, so only administrators may run one. */
const ADMIN_ROLES = [
  'admin',
  'Platform Admin',
  'Super Administrator',
  'Admin Level 1',
  'Admin Level 2',
  'Partner Business Administrator',
];

/** Manual sends for the same organisation and check-in type are rate limited. */
const MANUAL_COOLDOWN_MS = 5 * 60 * 1000;
const lastManualSend = new Map<string, number>();

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    const internalCall = isInternalCall(req);

    if (!user && !internalCall) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // A browser caller must be an administrator. Without this any employee could
    // dispatch cards and emails to the entire roster and burn AI credits.
    if (!internalCall) {
      const role = String(user?.app_role || user?.data?.app_role || user?.role || '');
      if (!ADMIN_ROLES.includes(role)) {
        return Response.json({ error: 'Forbidden — administrator access required' }, { status: 403 });
      }
    }

    const payload = await req.json().catch(() => ({}));
    const checkInType = payload.check_in_type || 'morning';
    const icIds = Array.isArray(payload.ic_ids) ? payload.ic_ids.filter(Boolean) : null;

    // Resolve the target client. A browser caller is never trusted with the
    // client_id it sent: the tenant resolver decides which client this person
    // may act on (their own organisation, or one within an oversight
    // portfolio), so check-ins can only ever go to an authorised roster.
    let clientId = payload.client_id;
    if (!internalCall) {
      const ctx = await resolveActiveClient(base44, user, payload.client_id || null);
      if (ctx.blocked || !ctx.client_id) {
        return Response.json({ error: 'Not authorised for that client' }, { status: 403 });
      }
      clientId = ctx.client_id;
    } else if (!clientId && user) {
      clientId = user?.data?.client_id || user?.client_id;
    }
    if (!clientId) {
      return Response.json({ error: 'client_id is required' }, { status: 400 });
    }

    // Repeated manual sends are throttled per organisation and check-in type, so
    // a held-down button cannot flood the roster or re-run AI question text.
    if (!internalCall) {
      const key = `${clientId}:${checkInType}`;
      const now = Date.now();
      const elapsed = now - (lastManualSend.get(key) || 0);
      if (elapsed < MANUAL_COOLDOWN_MS) {
        const minutes = Math.ceil((MANUAL_COOLDOWN_MS - elapsed) / 60000);
        return Response.json(
          { error: `Check-in cards were just sent for this organisation — try again in ${minutes} minute(s).` },
          { status: 429 }
        );
      }
      lastManualSend.set(key, now);
    }

    const serviceBase44 = base44.asServiceRole;

    // Fetch the client (for questions) and the active IC roster in parallel
    const [client, allIcRows, taxonomy] = await Promise.all([
      serviceBase44.entities.Client.get(clientId).catch(() => null),
      serviceBase44.entities.ICRoster.filter({
        client_id: clientId,
        is_active: true,
        check_in_enabled: true,
      }).catch(() => []),
      loadTaxonomy(serviceBase44, clientId),
    ]);

    // Filter to specific IC IDs if individual sending was requested
    const icRows = icIds && icIds.length > 0
      ? (allIcRows || []).filter((ic: any) => icIds.includes(ic.id))
      : (allIcRows || []);

    // "both" sends a morning card and an evening card to each IC.
    const types = checkInType === 'both' ? ['morning', 'evening'] : [checkInType];

    const APP_URL = 'https://curiosityled.ai';
    const all = icRows || [];
    const results: any[] = [];
    let graphToken: string | null = null;

    for (const type of types) {
      // Resolve questions (measures + custom, with AI text generated server-side)
      const { measures, customQuestions, questionsUsed } = await getICQuestions(
        serviceBase44,
        client,
        type
      );

      for (const ic of all) {
        // Each person receives only the questions aimed at their own role.
        const icQuestions = questionsForIC(customQuestions, ic, taxonomy);
        // Nothing standard switched on and no questions for this role: the
        // standard measures come back so the card is never empty.
        const icMeasures = withStandardMeasures(client, measures, icQuestions);
        const channel = ic.preferred_channel || 'both';
        const hasTeams = !!ic.teams_conversation_id;
        const wantsTeams = (channel === 'teams' || channel === 'both') && hasTeams;
        const wantsEmail = channel === 'email' || channel === 'both' || !hasTeams;
        const entry: any = { ic_id: ic.id, ic_email: ic.email, check_in_type: type, teams: 'skipped', email_status: 'skipped' };

        // Teams Adaptive Card
        if (wantsTeams) {
          try {
            if (!graphToken) graphToken = await getGraphToken();
            const card = buildICCheckInCard(ic, icMeasures, icQuestions, type, questionsUsed);
            await sendCardToTeams(ic.teams_conversation_id, card, graphToken);
            entry.teams = 'sent';
          } catch (e: any) {
            entry.teams = 'failed';
            entry.teams_error = e.message;
          }
        }

        // Email with question context + web fallback link
        if (wantsEmail && ic.email && ic.web_access_token) {
          const link = `${APP_URL}/ic-checkin?token=${ic.web_access_token}`;
          try {
            const html = buildICCheckInEmailHTML(ic, icMeasures, icQuestions, type, link);
            await serviceBase44.integrations.Core.SendEmail({
              to: ic.email,
              subject: `Your daily check-in`,
              html,
              text:
                `Hi ${ic.name?.split(' ')[0] || ''},\n\n` +
                `Here is your ${type} check-in. Complete it here (takes about a minute):\n${link}\n\n` +
                `— Curiosity Led`,
            });
            entry.email_status = 'sent';
          } catch (e: any) {
            entry.email_status = 'failed';
            entry.email_error = e.message;
          }
        }

        results.push(entry);
      }
    }

    const teamsSent = results.filter((r) => r.teams === 'sent').length;
    const emailSent = results.filter((r) => r.email_status === 'sent').length;
    const skippedNoConversation = all.filter((ic: any) => !ic.teams_conversation_id).length;

    return Response.json({
      success: true,
      check_in_type: checkInType,
      sent: teamsSent,
      emailed: emailSent,
      failed: results.filter((r) => r.teams === 'failed' || r.email_status === 'failed').length,
      skipped_no_conversation: skippedNoConversation,
      details: results,
    });
  } catch (error) {
    console.error('[sendICCheckInCards] error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
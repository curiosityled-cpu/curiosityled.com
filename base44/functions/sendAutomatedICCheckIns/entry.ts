/**
 * sendAutomatedICCheckIns — scheduled function that sends daily check-in
 * cards to frontline ICs for every client that has IC check-in automation
 * enabled in Client.settings.check_in_config.ic_automation_enabled.
 *
 * Called hourly by the "IC Daily Check-In Automation" workflow. Each client's
 * own check_in_config decides the days and the send times: the run only sends
 * when the client's local hour matches the hour the administrator chose.
 * Uses the INTERNAL_FUNCTION_SECRET for auth (automation-to-automation).
 *
 * For each enabled client, reuses the same delivery logic as sendICCheckInCards:
 * Teams Adaptive Card + HTML email with web fallback link.
 *
 * Skips any client that has not set business_timezone (per PRD requirement:
 * "do not activate scheduled sending until that timezone is explicitly set").
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { authorizeScheduledTask } from '../../shared/scheduledTaskAuth.ts';
import {
  checkInDayAllowed,
  checkInDueNow,
  tenantTimeZone,
} from '../../shared/orgNotificationSettings.ts';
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

const APP_URL = 'https://curiosityled.ai';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Security: require internal secret or admin credentials
    const auth = await authorizeScheduledTask(req, base44);
    if (!auth.authorized) return auth.response;

    const serviceBase44 = base44.asServiceRole;

    // Fetch all clients
    const allClients = await serviceBase44.entities.Client.list('-created_date', 500).catch(() => []);

    // Filter to clients with IC automation enabled AND business_timezone set
    const enabledClients = (allClients || []).filter((c: any) =>
      c?.settings?.check_in_config?.ic_automation_enabled === true &&
      c?.business_timezone
    );

    const summary: any[] = [];
    let totalSent = 0;
    let totalEmailed = 0;
    let totalFailed = 0;
    let totalSkippedNoTz = 0;

    for (const client of enabledClients) {
      const clientId = client.id;
      const checkInType = client?.settings?.check_in_config?.ic_automation_type || 'morning';
      const timeZone = tenantTimeZone(client);

      // The workflow runs hourly. The organisation's own days and send times
      // decide whether this is the run that sends anything, so the schedule an
      // administrator saved is the schedule that actually runs.
      if (!checkInDayAllowed(client.settings, timeZone)) {
        summary.push({ client_id: clientId, client_name: client.name, skipped: 'not_a_check_in_day' });
        continue;
      }

      // "both" sends a morning card and an evening card, each at its own time.
      const wanted = checkInType === 'both' ? ['morning', 'evening'] : [checkInType];
      const types = wanted.filter((type) => checkInDueNow(client.settings, type, timeZone));
      if (types.length === 0) {
        summary.push({ client_id: clientId, client_name: client.name, skipped: 'outside_send_time' });
        continue;
      }

      try {
        const icRows = await serviceBase44.entities.ICRoster.filter({
          client_id: clientId,
          is_active: true,
          check_in_enabled: true,
        }).catch(() => []);

        // The organisation's role list, so a roster title worded differently from
        // it still resolves to the role it belongs to.
        const taxonomy = await loadTaxonomy(serviceBase44, clientId);

        let graphToken: string | null = null;
        let teamsSent = 0;
        let emailSent = 0;
        let failed = 0;

        for (const type of types) {
          // Resolve questions (measures + custom, with AI text generated server-side)
          const { measures, customQuestions, questionsUsed } = await getICQuestions(
            serviceBase44,
            client,
            type
          );

          for (const ic of icRows || []) {
            // Each person receives only the questions aimed at their own role.
            const icQuestions = questionsForIC(customQuestions, ic, taxonomy);
            // Nothing standard switched on and no questions for this role: the
            // standard measures come back so the card is never empty.
            const icMeasures = withStandardMeasures(client, measures, icQuestions);
            const channel = ic.preferred_channel || 'both';
            const hasTeams = !!ic.teams_conversation_id;
            const wantsTeams = (channel === 'teams' || channel === 'both') && hasTeams;
            const wantsEmail = channel === 'email' || channel === 'both' || !hasTeams;

            if (wantsTeams) {
              try {
                if (!graphToken) graphToken = await getGraphToken();
                const card = buildICCheckInCard(ic, icMeasures, icQuestions, type, questionsUsed);
                await sendCardToTeams(ic.teams_conversation_id, card, graphToken);
                teamsSent++;
              } catch {
                failed++;
              }
            }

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
                    `Here is your daily check-in. Complete it here (takes about a minute):\n${link}\n\n` +
                    `— Curiosity Led`,
                });
                emailSent++;
              } catch {
                failed++;
              }
            }
          }
        }

        totalSent += teamsSent;
        totalEmailed += emailSent;
        totalFailed += failed;
        summary.push({ client_id: clientId, client_name: client.name, teams_sent: teamsSent, emailed: emailSent, failed });
      } catch (e: any) {
        summary.push({ client_id: clientId, client_name: client.name, error: e.message });
      }
    }

    // Count clients skipped for missing timezone
    totalSkippedNoTz = (allClients || []).filter((c: any) =>
      c?.settings?.check_in_config?.ic_automation_enabled === true && !c?.business_timezone
    ).length;

    return Response.json({
      success: true,
      clients_processed: enabledClients.length,
      teams_sent: totalSent,
      emailed: totalEmailed,
      failed: totalFailed,
      skipped_no_timezone: totalSkippedNoTz,
      details: summary,
    });
  } catch (error) {
    console.error('[sendAutomatedICCheckIns] error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
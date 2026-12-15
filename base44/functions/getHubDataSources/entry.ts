/**
 * getHubDataSources — what the Hub is actually reading, and from where.
 *
 * Every figure in the Hub rests on a source. This returns that list for the
 * resolved tenant: the platform-native record sets the Hub already reads
 * (check-ins, capability assessments, goals, development activity) and the
 * external connections that can add to them (Microsoft Teams, Slack, Homebase,
 * calendar sync).
 *
 * Rules this keeps, because the Hub's honesty depends on them:
 *   - A source is "connected" only when this tenant's own records, or its own
 *     stored connection, say so. Nothing is inferred from another tenant, from
 *     a demo fixture, or from what a package allows.
 *   - Teams and Slack report adoption and cadence only. Message content is
 *     never read, stored or returned here.
 *   - There is no demo or simulated path. Every source is marked
 *     simulated:false, and the Hub refuses to render one that is not.
 *
 * Organisation reporting roles only. Never returns names or message content.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';

const VIEWER_ROLES = [
  'admin',
  'Admin Level 1',
  'Admin Level 2',
  'Super Administrator',
  'Partner Business Administrator',
  'Platform Admin',
  'HRBP',
  'Analyst',
  'Executive',
];

const WINDOW_DAYS = 14;

function dayKey(offsetDays: number) {
  return new Date(Date.now() - offsetDays * 86400000).toISOString().slice(0, 10);
}

function rowsOf(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function pct(part: number, whole: number): number | null {
  if (!whole) return null;
  return Math.round((part / whole) * 100);
}

/** Every source object is built here so no caller can leave the flag off. */
function makeSource(input: {
  key: string;
  label: string;
  kind: 'platform' | 'integration';
  status: 'connected' | 'pending' | 'attention' | 'not_connected';
  detail: string;
  metrics?: { label: string; value: string }[];
  consent_note?: string | null;
  content_policy?: string | null;
}) {
  return {
    key: input.key,
    label: input.label,
    kind: input.kind,
    status: input.status,
    connected: input.status === 'connected',
    detail: input.detail,
    metrics: input.metrics || [],
    consent_note: input.consent_note ?? null,
    content_policy: input.content_policy ?? null,
    simulated: false,
  };
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const userRole = user.app_role || user.data?.app_role || user.role;
    if (!VIEWER_ROLES.includes(userRole)) {
      return Response.json({ error: 'Forbidden: organisation reporting access required' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const tenant = await resolveActiveClient(base44, user, body.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);

    const clientId = tenant.client_id || '';
    if (!clientId) return Response.json({ error: 'No client linked to your account' }, { status: 403 });

    const svc = base44.asServiceRole;
    const checkInSince = dayKey(WINDOW_DAYS);
    const sinceIso = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString();

    const [
      checkInsRaw,
      assessmentsRaw,
      goalsRaw,
      learningRaw,
      journeysRaw,
      usersRaw,
      rosterRaw,
      teamsConfigRaw,
      teamsLinksRaw,
      teamsAuditRaw,
      syncRecordsRaw,
      connectionsRaw,
      assumptionRaw,
      interventionsRaw,
    ] = await Promise.all([
      svc.entities.DailyCheckIn
        .filter({ client_id: clientId, check_in_date: { $gte: checkInSince } }, '-check_in_date', 5000)
        .catch(() => []),
      svc.entities.Assessment.filter({ client_id: clientId }, '-created_date', 500).catch(() => []),
      svc.entities.Goal.filter({ client_id: clientId }, '-created_date', 500).catch(() => []),
      svc.entities.AssignedLearning.filter({ client_id: clientId }, '-created_date', 500).catch(() => []),
      svc.entities.JourneyEnrollment.filter({ client_id: clientId }, '-created_date', 500).catch(() => []),
      svc.entities.User.filter({ client_id: clientId }, '-created_date', 2000).catch(() => []),
      svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 2000).catch(() => []),
      svc.entities.TeamsTenantConfig.filter({ client_id: clientId }).catch(() => []),
      svc.entities.TeamsIdentityLink.filter({ client_id: clientId }, '-last_seen_at', 2000).catch(() => []),
      svc.entities.AtreusActionAudit.filter({ client_id: clientId }, '-created_date', 1000).catch(() => []),
      svc.entities.IntegrationSyncRecord.filter({ client_id: clientId }, '-created_date', 500).catch(() => []),
      svc.entities.TenantIntegrationConnection.filter({ client_id: clientId }, '-created_date', 50).catch(() => []),
      svc.entities.WorkforceAssumption.filter({ client_id: clientId }, '-updated_at', 5).catch(() => []),
      svc.entities.InterventionRecord.filter({ client_id: clientId }, '-start_date', 500).catch(() => []),
    ]);

    const checkIns = rowsOf(checkInsRaw);
    const users = rowsOf(usersRaw);
    const roster = rowsOf(rosterRaw).filter((r: any) => r && r.is_active !== false);
    const teamsConfig = rowsOf(teamsConfigRaw)[0] || null;
    const teamsLinks = rowsOf(teamsLinksRaw);
    const teamsAudit = rowsOf(teamsAuditRaw).filter(
      (a: any) => String(a?.created_date || '') >= sinceIso
    );
    const syncRecords = rowsOf(syncRecordsRaw).filter(
      (r: any) => String(r?.occurred_at || r?.created_date || '') >= sinceIso
    );
    const connections = rowsOf(connectionsRaw);

    // Who could answer at all: registered people in this tenant plus the
    // frontline roster identities that never log in.
    const peopleEmails = new Set<string>();
    users.forEach((u: any) => {
      const email = String(u?.email || '').toLowerCase();
      if (email) peopleEmails.add(email);
    });
    roster.forEach((r: any) => {
      const email = String(r?.email || '').toLowerCase();
      if (email) peopleEmails.add(email);
    });

    const checkInPeople = new Set(
      checkIns.map((c: any) => String(c?.user_email || '').toLowerCase()).filter(Boolean)
    );

    const activeLinks = teamsLinks.filter((l: any) => l?.status === 'active');
    const slackRecords = syncRecords.filter((r: any) => String(r?.system || '').toLowerCase().includes('slack'));
    const calendarRecords = syncRecords.filter((r: any) => {
      const system = String(r?.system || '').toLowerCase();
      return system.includes('outlook') || system.includes('google') || system.includes('calendar');
    });
    const homebase = connections.find((c: any) => String(c?.integration_key || '').toLowerCase() === 'homebase') || null;

    // ── Platform-native record sets ──────────────────────────────────────────
    const checkInSource = makeSource({
      key: 'check_ins',
      label: 'Daily check-ins',
      kind: 'platform',
      status: checkInPeople.size > 0 ? 'connected' : 'not_connected',
      detail:
        checkInPeople.size > 0
          ? `${checkIns.length} check-ins from ${checkInPeople.size} of ${peopleEmails.size} people in the last ${WINDOW_DAYS} days.`
          : `No check-ins recorded in the last ${WINDOW_DAYS} days.`,
      metrics: [
        { label: 'Participation', value: pct(checkInPeople.size, peopleEmails.size) === null ? '—' : `${pct(checkInPeople.size, peopleEmails.size)}%` },
        { label: 'Check-ins', value: String(checkIns.length) },
      ],
      content_policy: 'Answers stay private to the person. Only participation and group distributions reach the Hub.',
    });

    const assessmentSource = makeSource({
      key: 'assessments',
      label: 'Capability assessments',
      kind: 'platform',
      status: rowsOf(assessmentsRaw).length > 0 ? 'connected' : 'not_connected',
      detail:
        rowsOf(assessmentsRaw).length > 0
          ? `${rowsOf(assessmentsRaw).length} assessment records available to the leadership read.`
          : 'No assessment data — leadership health reads as unknown, not as zero.',
      metrics: [{ label: 'Records', value: String(rowsOf(assessmentsRaw).length) }],
    });

    const goalsSource = makeSource({
      key: 'goals',
      label: 'Goals & execution',
      kind: 'platform',
      status: rowsOf(goalsRaw).length > 0 ? 'connected' : 'not_connected',
      detail:
        rowsOf(goalsRaw).length > 0
          ? `${rowsOf(goalsRaw).length} goals in this organisation.`
          : 'No goals recorded yet.',
      metrics: [{ label: 'Goals', value: String(rowsOf(goalsRaw).length) }],
    });

    const learningCount = rowsOf(learningRaw).length;
    const journeyCount = rowsOf(journeysRaw).length;
    const developmentSource = makeSource({
      key: 'development',
      label: 'Development activity',
      kind: 'platform',
      status: learningCount + journeyCount > 0 ? 'connected' : 'not_connected',
      detail:
        learningCount + journeyCount > 0
          ? `${learningCount} assigned learning items and ${journeyCount} journey enrolments.`
          : 'No learning or journey activity recorded yet.',
      metrics: [
        { label: 'Learning', value: String(learningCount) },
        { label: 'Journeys', value: String(journeyCount) },
      ],
    });

    // ── External connections ─────────────────────────────────────────────────
    const teamsStatus = !teamsConfig
      ? 'not_connected'
      : teamsConfig.status === 'active'
        ? 'connected'
        : teamsConfig.status === 'pending_approval'
          ? 'pending'
          : 'attention';

    const interactionsPerWeek = teamsAudit.length / (WINDOW_DAYS / 7);
    const teamsSource = makeSource({
      key: 'teams',
      label: 'Microsoft Teams',
      kind: 'integration',
      status: teamsStatus,
      detail:
        teamsStatus === 'connected'
          ? `Microsoft 365 tenant ${teamsConfig?.tenant_display_name || teamsConfig?.microsoft_tenant_id || ''} approved. ${activeLinks.length} of ${peopleEmails.size} people linked.`
          : teamsStatus === 'pending'
            ? 'Approval pending — no Teams activity is read until the Microsoft tenant approves the app.'
            : teamsStatus === 'attention'
              ? `Connection ${teamsConfig?.status || 'suspended'} — Teams activity is not being read.`
              : 'Not connected. Adoption and cadence will appear here once a Microsoft tenant is approved.',
      metrics:
        teamsStatus === 'connected'
          ? [
              { label: 'People linked', value: `${activeLinks.length}` },
              { label: 'Adoption', value: pct(activeLinks.length, peopleEmails.size) === null ? '—' : `${pct(activeLinks.length, peopleEmails.size)}%` },
              { label: 'Interactions (14d)', value: String(teamsAudit.length) },
              { label: 'Cadence', value: `${interactionsPerWeek.toFixed(1)}/week` },
            ]
          : [],
      consent_note: 'Each person links their own Microsoft account. A link is the only thing that lets Teams act as them.',
      content_policy: 'Adoption and cadence only. Message content is never read, stored or shown.',
    });

    const slackSource = makeSource({
      key: 'slack',
      label: 'Slack',
      kind: 'integration',
      status: slackRecords.length > 0 ? 'connected' : 'not_connected',
      detail:
        slackRecords.length > 0
          ? `${slackRecords.length} inbound Slack events in the last ${WINDOW_DAYS} days.`
          : 'No inbound Slack channel is authorised for this organisation.',
      metrics:
        slackRecords.length > 0
          ? [
              { label: 'Events (14d)', value: String(slackRecords.length) },
              { label: 'Cadence', value: `${(slackRecords.length / (WINDOW_DAYS / 7)).toFixed(1)}/week` },
            ]
          : [],
      content_policy: 'Channel events only. Message content is never read.',
    });

    const homebaseStatus = !homebase
      ? 'not_connected'
      : homebase.status === 'connected'
        ? 'connected'
        : homebase.status === 'needs_attention'
          ? 'attention'
          : 'not_connected';

    const homebaseSource = makeSource({
      key: 'homebase',
      label: 'Homebase labour',
      kind: 'integration',
      status: homebaseStatus,
      detail:
        homebaseStatus === 'connected'
          ? `Connected${homebase.last_sync_status && homebase.last_sync_status !== 'never' ? ` · last sync ${homebase.last_sync_status}` : ''}. Workload context only.`
          : homebaseStatus === 'attention'
            ? 'Connected but the last sync failed — labour figures are stale.'
            : 'Not connected. Operational workload cannot be shown per account.',
      metrics:
        homebase?.last_sync_at ? [{ label: 'Last sync', value: String(homebase.last_sync_at).slice(0, 10) }] : [],
      content_policy: 'Hours and headcount only. Never joined to a person\u2019s check-in answers.',
    });

    const calendarSource = makeSource({
      key: 'calendar',
      label: 'Calendar sync',
      kind: 'integration',
      status: calendarRecords.length > 0 ? 'connected' : 'not_connected',
      detail:
        calendarRecords.length > 0
          ? `${calendarRecords.length} calendar events synced in the last ${WINDOW_DAYS} days.`
          : 'No calendar account is connected for this organisation.',
      metrics: calendarRecords.length > 0 ? [{ label: 'Events (14d)', value: String(calendarRecords.length) }] : [],
      content_policy: 'Event times and titles only, for meeting-load context. Never message bodies.',
    });

    // The seat-economics model is a source in its own right: a dollar figure is
    // only as trustworthy as the assumptions behind it, and those are entered by
    // this tenant rather than shipped by us.
    const assumption = rowsOf(assumptionRaw)[0] || null;
    const attritionModelSource = makeSource({
      key: 'attrition_model',
      label: 'Seat-economics model',
      kind: 'platform',
      status: assumption ? 'connected' : 'not_connected',
      detail: assumption
        ? `Your own assumptions, last set ${String(assumption.updated_at || '').slice(0, 10) || 'recently'}: replacement cost, baseline attrition and ramp.`
        : 'No assumptions entered yet, so exposure is shown against stated defaults and labelled as such.',
      metrics: assumption
        ? [
            { label: 'Replacement cost', value: String(assumption.replacement_cost ?? '—') },
            { label: 'Baseline attrition', value: assumption.baseline_annual_attrition_pct == null ? '—' : `${assumption.baseline_annual_attrition_pct}%` },
          ]
        : [],
      content_policy: 'Tenant-entered assumptions only. Never inferred from another tenant or from a benchmark.',
    });

    const interventionRows = rowsOf(interventionsRaw);
    const interventionSource = makeSource({
      key: 'interventions',
      label: 'Intervention ledger',
      kind: 'platform',
      status: interventionRows.length > 0 ? 'connected' : 'not_connected',
      detail:
        interventionRows.length > 0
          ? `${interventionRows.length} interventions recorded, so their effect can be measured rather than claimed.`
          : 'No interventions logged yet — the Hub can show what changed but not yet what you did about it.',
      metrics: [{ label: 'Recorded', value: String(interventionRows.length) }],
      content_policy: 'Decisions, owners and measured effect only. Never a person\u2019s answer or score.',
    });

    const sources = [
      checkInSource,
      assessmentSource,
      goalsSource,
      developmentSource,
      teamsSource,
      slackSource,
      homebaseSource,
      calendarSource,
      attritionModelSource,
      interventionSource,
    ];

    const connected = sources.filter((s) => s.connected);
    const integrationSources = sources.filter((s) => s.kind === 'integration');
    const integrationConnected = integrationSources.filter((s) => s.connected).length;

    return Response.json({
      client_id: clientId,
      generated_at: new Date().toISOString(),
      window_days: WINDOW_DAYS,
      people_total: peopleEmails.size,
      sources,
      summary: {
        total: sources.length,
        connected: connected.length,
        platform_connected: sources.filter((s) => s.kind === 'platform' && s.connected).length,
        integration_connected: integrationConnected,
        integration_total: integrationSources.length,
        confidence_pct: pct(connected.length, sources.length) ?? 0,
        platform_only: integrationConnected === 0,
      },
    });
  } catch (error: any) {
    console.error('getHubDataSources error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
}
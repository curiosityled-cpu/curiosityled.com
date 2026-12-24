import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizeScheduledTask } from '../../shared/scheduledTaskAuth.ts';
import {
  answerFor,
  clamp,
  daysAgo,
  hashUnit,
  questionsFor,
  scoresFor,
  slugify,
  tierForTitle,
  weekdaysOfHistory,
} from '../../shared/demoSeedHelpers.ts';
import {
  LEADERSHIP_LEVELS,
  clearLeadershipLayer,
  seedLeadershipLayer,
  type DemoLeader,
} from '../../shared/demoLeadershipSeed.ts';

/**
 * seedBpoDemoTenant — builds the BPO demonstration tenant used to walk prospects
 * through the platform.
 *
 * The tenant is a *mirror*: its package, industry, role taxonomy, check-in rhythm
 * (evening only, custom KPI questions, no Likert measures) and Leadership
 * Intelligence settings are copied from the live Go Flat Bridge tenant at run
 * time, so the demo never drifts from the real BPO configuration. On top of that
 * configuration it writes the working data a walkthrough needs — four customer
 * accounts, a frontline roster, six weeks of check-ins, goals, KPIs, seat
 * economics and a logged intervention.
 *
 * Who drives it: registered logins cannot be minted from code, so the frontline
 * roster reports to the administrator who runs this function (or to the address
 * passed as manager_email). Switching the active organisation into this tenant
 * therefore lands that person in a populated manager view.
 *
 * Idempotent: a second run reports what already exists. `reset: true` clears this
 * demo tenant's own records (and only this tenant's) and rebuilds them.
 *
 * The tenant is marked synthetic (settings.succession_demo) so it is labelled as
 * a demo wherever the platform reports provenance.
 */

const DEMO_SLUG = 'summit-freight-demo';
const DEMO_NAME = 'Summit Freight Partners (SYNTHETIC DEMO)';
const SOURCE_TENANT_NAME = 'Go Flat Bridge';
const DEMO_DOMAIN = 'summitfreight.example.test';
const WEEKS_OF_HISTORY = 6;
const DRIVER_CHECK_IN_DAYS = 10;

// ── The four customer accounts the BPO serves ───────────────────────────────
const ACCOUNTS = [
  { key: 'apex', name: 'Apex Freight Lines', account_type: 'logistics', industry: 'freight brokerage', headcount: 60, threshold: 25, leavers: 14, contact: 'Tessa Moreau' },
  { key: 'northline', name: 'Northline Warehousing', account_type: 'warehousing', industry: 'warehousing', headcount: 40, threshold: 30, leavers: 17, contact: 'Ben Aldridge' },
  { key: 'cobalt', name: 'Cobalt Last-Mile', account_type: 'transport', industry: 'last-mile delivery', headcount: 30, threshold: 22, leavers: 9, contact: 'Ruth Villanueva' },
  { key: 'vantage', name: 'Vantage Customer Care', account_type: 'customer_service', industry: 'customer service', headcount: 25, threshold: 28, leavers: 11, contact: 'Owen Baptiste' },
];

// ── Frontline staff who never log in: they check in by link, not by account ─
const ROSTER = [
  { name: 'Imani Bello', title: 'Logistics Representative — Tracking', account: 'apex', team: 'Apex — Shift A', participation: 0.82 },
  { name: 'Rafael Duarte', title: 'Logistics Representative — Tracking', account: 'apex', team: 'Apex — Shift B', participation: 0.71 },
  { name: 'Grace Mwangi', title: 'Logistics Representative — Tracking', account: 'northline', team: 'Northline — Shift A', participation: 0.79 },
  { name: 'Dmitri Sokolov', title: 'Logistics Representative — Tracking', account: 'northline', team: 'Northline — Shift B', participation: 0.68 },
  { name: 'Aisha Rahman', title: 'Logistics Representative — Customer Sales / Service', account: 'vantage', team: 'Vantage — Shift A', participation: 0.84 },
  { name: 'Luis Ferrer', title: 'Logistics Representative — Customer Sales / Service', account: 'vantage', team: 'Vantage — Shift A', participation: 0.77 },
  { name: 'Noor Haddad', title: 'Logistics Representative — Customer Sales / Service', account: 'vantage', team: 'Vantage — Shift B', participation: 0.73 },
  { name: 'Kwame Mensah', title: 'Logistics Representative — Carrier Sales', account: 'cobalt', team: 'Cobalt — Shift A', participation: 0.81 },
  { name: 'Elena Petrova', title: 'Logistics Representative — Carrier Sales', account: 'cobalt', team: 'Cobalt — Shift B', participation: 0.66 },
  { name: 'Simone Clarke', title: 'HR Clerk', account: null, team: 'Administration', participation: 0.75 },
];

// The two Cobalt shifts carry the heaviest load, which is what the walkthrough
// reads in the pattern and exposure views.
const HIGH_LOAD_ACCOUNTS = ['cobalt'];

// ── The leadership layer: the people the frontline reports up through ──────
// Written in reporting order, so each person's manager already exists when they
// are created. Shift supervisors own a shift, account managers own a customer
// account, directors own a function, and the executive team sits above them.
const LEADERSHIP: DemoLeader[] = [
  { key: 'ceo', name: 'Rosalind Vega', title: 'Chief Executive Officer', department: 'Executive', leadership_level: LEADERSHIP_LEVELS.executive, participation: 0.9 },
  { key: 'coo', name: 'Malik Barlow', title: 'Chief Operating Officer', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.executive, reports_to: 'ceo', participation: 0.92 },
  { key: 'vp_ops', name: 'Nadia Kirilenko', title: 'VP of Operations', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.vp, reports_to: 'coo', participation: 0.88, account: 'cobalt' },
  { key: 'vp_client', name: 'Julian Boateng', title: 'VP of Client Services', department: 'Client', leadership_level: LEADERSHIP_LEVELS.vp, reports_to: 'coo', participation: 0.86, account: 'vantage' },
  { key: 'dir_delivery', name: 'Corinne Delacroix', title: 'Director of Delivery', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.director, reports_to: 'vp_ops', participation: 0.85, account: 'apex' },
  { key: 'dir_client', name: 'Alma Truscott', title: 'Director of Client Services', department: 'Client', leadership_level: LEADERSHIP_LEVELS.director, reports_to: 'vp_client', participation: 0.89, account: 'vantage' },
  { key: 'mgr_apex', name: 'Seth Achterberg', title: 'Account Manager', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.manager, reports_to: 'dir_delivery', participation: 0.83, account: 'apex' },
  { key: 'mgr_northline', name: 'Nora Whitlock', title: 'Account Manager', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.manager, reports_to: 'dir_delivery', participation: 0.8, account: 'northline' },
  { key: 'mgr_cobalt', name: 'Desmond Ashford', title: 'Account Manager', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.manager, reports_to: 'dir_delivery', participation: 0.78, account: 'cobalt' },
  { key: 'mgr_vantage', name: 'Beatriz Solano', title: 'Account Manager', department: 'Client', leadership_level: LEADERSHIP_LEVELS.manager, reports_to: 'dir_client', participation: 0.84, account: 'vantage' },
  { key: 'mgr_hr', name: 'Simone Okonjo', title: 'HR Manager', department: 'Administration', leadership_level: LEADERSHIP_LEVELS.manager, reports_to: 'coo', participation: 0.87 },
  { key: 'sup_apex_a', name: 'Halima Yusuf', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_apex', participation: 0.85, account: 'apex' },
  { key: 'sup_apex_b', name: 'Danny Castellano', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_apex', participation: 0.76, account: 'apex' },
  { key: 'sup_north_a', name: 'Ingrid Halvorsen', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_northline', participation: 0.82, account: 'northline' },
  { key: 'sup_north_b', name: 'Marcus Bell', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_northline', participation: 0.74, account: 'northline' },
  { key: 'sup_cobalt_a', name: 'Ravi Chandran', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_cobalt', participation: 0.8, account: 'cobalt' },
  { key: 'sup_cobalt_b', name: 'Elena Markovic', title: 'Shift Supervisor', department: 'Operations', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_cobalt', participation: 0.72, account: 'cobalt' },
  { key: 'sup_vantage_a', name: 'Tomas Ibarra', title: 'Shift Supervisor', department: 'Client', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_vantage', participation: 0.86, account: 'vantage' },
  { key: 'sup_vantage_b', name: 'Ayesha Kamara', title: 'Shift Supervisor', department: 'Client', leadership_level: LEADERSHIP_LEVELS.supervisor, reports_to: 'mgr_vantage', participation: 0.75, account: 'vantage' },
];

// Which supervisor owns each shift, so the frontline hangs from the right person.
const TEAM_SUPERVISOR: Record<string, string> = {
  'Apex — Shift A': 'sup_apex_a',
  'Apex — Shift B': 'sup_apex_b',
  'Northline — Shift A': 'sup_north_a',
  'Northline — Shift B': 'sup_north_b',
  'Cobalt — Shift A': 'sup_cobalt_a',
  'Cobalt — Shift B': 'sup_cobalt_b',
  'Vantage — Shift A': 'sup_vantage_a',
  'Vantage — Shift B': 'sup_vantage_b',
  Administration: 'mgr_hr',
};

// The mirrored taxonomy describes the real BPO's roles, so the leadership titles
// the demonstration adds are appended to it rather than replacing it. The source
// tenant's own tiers and mappings stay exactly as they are.
const LEADERSHIP_TIERS = [
  { id: 'vp', label: 'Vice President', order: 5 },
  { id: 'director', label: 'Director', order: 6 },
];

const LEADERSHIP_MAPPINGS = [
  { title: 'Chief Executive Officer', tier_id: 'tier_1', track_id: 'governance', reports_to: 'Board of Directors' },
  { title: 'Chief Operating Officer', tier_id: 'tier_1', track_id: 'governance', reports_to: 'Chief Executive Officer' },
  { title: 'VP of Operations', tier_id: 'vp', track_id: 'operations', reports_to: 'Chief Operating Officer' },
  { title: 'VP of Client Services', tier_id: 'vp', track_id: 'client', reports_to: 'Chief Operating Officer' },
  { title: 'Director of Delivery', tier_id: 'director', track_id: 'operations', reports_to: 'VP of Operations' },
  { title: 'Director of Client Services', tier_id: 'director', track_id: 'client', reports_to: 'VP of Client Services' },
  { title: 'Account Manager', tier_id: 'tier_2', track_id: 'client', reports_to: 'Director of Delivery' },
  { title: 'HR Manager', tier_id: 'tier_2', track_id: 'administration', reports_to: 'Chief Operating Officer' },
  { title: 'Shift Supervisor', tier_id: 'tier_3', track_id: 'operations', reports_to: 'Account Manager' },
];

function withLeadershipRoles(source: any) {
  const baseTiers = source?.tiers?.length
    ? source.tiers
    : [
        { id: 'tier_1', label: 'Tier 1', order: 0 },
        { id: 'tier_2', label: 'Tier 2', order: 1 },
        { id: 'tier_3', label: 'Tier 3', order: 2 },
        { id: 'tier_4', label: 'Tier 4', order: 3 },
      ];
  const tiers = [...baseTiers];
  for (const tier of LEADERSHIP_TIERS) {
    if (!tiers.some((t: any) => t.id === tier.id)) tiers.push(tier);
  }
  const mappings = [...(source?.title_mappings || [])];
  for (const mapping of LEADERSHIP_MAPPINGS) {
    if (!mappings.some((m: any) => m.title === mapping.title)) mappings.push(mapping);
  }
  return { tiers, tracks: source?.tracks || [], title_mappings: mappings };
}

const WELLBEING_ANSWERS = [
  'A clearer view of what is changing on the account would help me plan the week.',
  'Two of the tracking templates were down this morning, so the team worked around them.',
  'Shift handover notes are getting better; I had what I needed before the first call.',
  'Coaching on the harder carrier negotiations would help me hold the rate.',
  'Coverage was short after lunch, which put the queue behind for an hour.',
  'The new escalation path is clearer than last month, so fewer calls came back to me.',
  'More notice on volume spikes from the client would let us staff the late shift properly.',
  'I would value a short weekly review of the exceptions we escalated, to see what we missed.',
];

const INTERVENTIONS = [
  {
    title: 'Weekly 1:1 cadence reset with Cobalt shift leads',
    scope: 'account',
    account: 'cobalt',
    intervention_type: 'one_on_one_cadence',
    metric_key: 'high_load',
    expected_effect_pct: 12,
    status: 'active',
    hypothesis:
      'Cobalt shift leads were running the floor without a standing conversation about load. A fixed weekly 1:1 gives pressure a place to surface before it becomes absence.',
  },
  {
    title: 'Workload rebalance across Apex Shift A and Shift B',
    scope: 'account',
    account: 'apex',
    intervention_type: 'workload_rebalance',
    metric_key: 'participation',
    expected_effect_pct: 8,
    status: 'completed',
    hypothesis:
      'Shift A was absorbing the overflow from Shift B, so the same people carried two queues. Moving two tracking desks across should lift participation and hold the ETA target.',
  },
];

const DEMO_SCOPED_ENTITIES = [
  'CustomerAccount', 'EmployeeAssignment', 'ICRoster', 'CheckInCustomQuestion',
  'RoleTaxonomy', 'WorkforceAssumption', 'LihConfiguration', 'Goal', 'KPI',
  'DailyCheckIn', 'InterventionRecord', 'ManagerPortfolio', 'Notification', 'UserProfile',
];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const auth = await authorizeScheduledTask(req, base44);
    if (!auth.authorized) return auth.response;

    const payload = await req.json().catch(() => ({}));
    const reset = payload?.reset === true;
    const svc = base44.asServiceRole;

    // The person who will drive the walkthrough owns the frontline team, because
    // registered logins cannot be created from code. An administrator may name a
    // different manager address explicitly.
    const caller = await base44.auth.me().catch(() => null);
    const driverEmail = String(payload?.manager_email || caller?.email || '').trim().toLowerCase();
    if (!driverEmail) {
      return Response.json(
        { error: 'manager_email is required when this runs without a signed-in administrator' },
        { status: 400 }
      );
    }

    // ── 1. The tenant this demo mirrors ────────────────────────────────────
    const sources = await svc.entities.Client.filter({ name: SOURCE_TENANT_NAME }, '-created_date', 1);
    const source = sources[0];
    if (!source) {
      return Response.json(
        { error: `Source tenant "${SOURCE_TENANT_NAME}" was not found — the demo mirrors its configuration and cannot be built without it.` },
        { status: 404 }
      );
    }

    // ── 2. The demo tenant itself ──────────────────────────────────────────
    const existing = await svc.entities.Client.filter({ slug: DEMO_SLUG }, '-created_date', 1);
    let demo = existing[0] || null;
    let createdTenant = false;

    const tenantFields = {
      name: DEMO_NAME,
      slug: DEMO_SLUG,
      type: 'direct_customer',
      status: 'active',
      industry: source.industry || 'BPO / Logistics',
      company_size: source.company_size || '1-300',
      contact_name: 'Dana Whitfield',
      contact_email: driverEmail,
      package: source.package || 'organization',
      business_timezone: source.business_timezone || 'America/New_York',
      manager_allowance: source.manager_allowance ?? null,
      participant_allowance: source.participant_allowance ?? null,
      onboarding_status: 'completed',
      notes:
        'Synthetic BPO demonstration tenant for prospect walkthroughs. Configuration mirrored from ' +
        `${SOURCE_TENANT_NAME}; frontline team reports to ${driverEmail}. ` +
        'Rebuild with seedBpoDemoTenant reset=true.',
      settings: {
        ...(source.settings || {}),
        // Authoritative synthetic marker: this tenant is never a real customer.
        succession_demo: true,
      },
    };

    if (!demo) {
      demo = await svc.entities.Client.create(tenantFields);
      createdTenant = true;
    } else {
      demo = await svc.entities.Client.update(demo.id, tenantFields);
    }
    const clientId = demo.id;

    // ── 3. Reset: clear only this tenant's own records ─────────────────────
    const cleared: Record<string, number> = {};
    if (reset) {
      for (const entity of DEMO_SCOPED_ENTITIES) {
        try {
          const rows = await svc.entities[entity].filter({ client_id: clientId }, '-created_date', 500);
          if (rows.length) {
            await svc.entities[entity].deleteMany({ client_id: clientId });
            cleared[entity] = rows.length;
          }
        } catch (error) {
          cleared[entity] = -1;
        }
      }
    } else {
      const alreadyThere = await svc.entities.ICRoster.count({ client_id: clientId }).catch(() => 0);
      if (alreadyThere > 0) {
        return Response.json({
          tenant: { id: clientId, name: demo.name, slug: DEMO_SLUG },
          created: false,
          message: 'Demo tenant already populated. Pass reset: true to rebuild it from the source configuration.',
        });
      }
    }

    // ── 4. Copy the configuration this demo mirrors ────────────────────────
    const sourceTaxonomy = (await svc.entities.RoleTaxonomy.filter({ client_id: source.id }, '-created_date', 1))[0] || null;
    const mirroredTaxonomy = withLeadershipRoles(sourceTaxonomy);
    await svc.entities.RoleTaxonomy.create({
      client_id: clientId,
      description: sourceTaxonomy?.description || 'Role taxonomy for the demonstration tenant.',
      tiers: mirroredTaxonomy.tiers,
      tracks: mirroredTaxonomy.tracks,
      title_mappings: mirroredTaxonomy.title_mappings,
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    // ── 4b. The leadership layer the frontline reports up through ──────────
    // Shift supervisors, account managers, directors, vice presidents and the
    // executive team are written as tenant members, so the chart has real levels
    // between the frontline and the top of the organisation. Demonstration
    // identities only: they hold no sign-in, and a rebuild clears them with the
    // rest of the demo.
    const clearedLeaders = await clearLeadershipLayer({
      svc,
      clientId,
      domain: DEMO_DOMAIN,
      leaders: LEADERSHIP,
    });
    if (clearedLeaders) cleared.leadership_roster = clearedLeaders;

    const leadership = await seedLeadershipLayer({
      svc,
      clientId,
      domain: DEMO_DOMAIN,
      rootManagerEmail: driverEmail,
      leaders: LEADERSHIP,
      taxonomy: mirroredTaxonomy,
      sector: 'BPO / Logistics',
      driverEmail,
    });

    const supervisorEmailFor = (team?: string) =>
      (team && leadership.byKey[TEAM_SUPERVISOR[team]]?.email) || driverEmail;

    const sourceQuestions = await svc.entities.CheckInCustomQuestion.filter({ client_id: source.id }, '-created_date', 300);
    const copiedQuestions = sourceQuestions.map((q: any) => ({
      client_id: clientId,
      title: q.title,
      description: q.description,
      question_key: q.question_key,
      response_type: q.response_type,
      anchored_choices_options: q.anchored_choices_options || [],
      unit_label: q.unit_label || '',
      target_role: q.target_role || '',
      target_emails: [],
      target_tiers: q.target_tiers || [],
      target_tracks: q.target_tracks || [],
      target_titles: q.target_titles || [],
      applies_to: q.applies_to || 'both',
      is_required: q.is_required === true,
      display_order: q.display_order || 0,
      is_active: q.is_active !== false,
      is_ai_generated: q.is_ai_generated === true,
      ai_topic: q.ai_topic || '',
      is_ic_fixed: q.is_ic_fixed === true,
      created_by_email: driverEmail,
    }));
    for (let i = 0; i < copiedQuestions.length; i += 100) {
      await svc.entities.CheckInCustomQuestion.bulkCreate(copiedQuestions.slice(i, i + 100));
    }

    const sourceLih = (await svc.entities.LihConfiguration.filter({ client_id: source.id }, '-created_date', 1))[0] || null;
    await svc.entities.LihConfiguration.create({
      client_id: clientId,
      me_benchmark_pct: sourceLih?.me_benchmark_pct ?? 75,
      me_watch_pct: sourceLih?.me_watch_pct ?? 65,
      min_assessments_for_briefing: sourceLih?.min_assessments_for_briefing ?? 5,
      minimum_group_size: sourceLih?.minimum_group_size ?? 5,
      context_note:
        'Five-day freight operation across four customer accounts. Evening check-ins carry operational KPIs and a private wellbeing question per role. Cobalt Last-Mile runs the heaviest late shift.',
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    const taxonomy = mirroredTaxonomy;

    // ── 5. Seat economics the exposure figures read ────────────────────────
    await svc.entities.WorkforceAssumption.create({
      client_id: clientId,
      currency: 'USD',
      replacement_cost: 16000,
      baseline_annual_attrition_pct: 34,
      ramp_months: 3,
      productivity_loss_pct: 40,
      contract_attrition_threshold_pct: 25,
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    // ── 6. Customer accounts ───────────────────────────────────────────────
    const accounts = {};
    for (const account of ACCOUNTS) {
      const record = await svc.entities.CustomerAccount.create({
        client_id: clientId,
        name: account.name,
        slug: slugify(account.name),
        industry: account.industry,
        account_type: account.account_type,
        contact_name: account.contact,
        contact_email: `${account.key}.contact@${DEMO_DOMAIN}`,
        status: 'active',
        contract_start_date: daysAgo(420),
        contract_headcount: account.headcount,
        contract_attrition_threshold_pct: account.threshold,
        voluntary_leavers_12m: account.leavers,
        notes: `${account.name} — served by Summit Freight under a ${account.threshold}% attrition ceiling.`,
      });
      accounts[account.key] = record;
    }

    // ── 7. Frontline roster and their account assignments ──────────────────
    const rosterRecords = [];
    for (const person of ROSTER) {
      const email = `${slugify(person.name).replace(/-/g, '.')}@${DEMO_DOMAIN}`;
      const profile = tierForTitle(taxonomy, person.title);
      const account = person.account ? accounts[person.account] : null;
      const ic = await svc.entities.ICRoster.create({
        client_id: clientId,
        name: person.name,
        email,
        job_title: person.title,
        role_tier: profile.tier,
        role_track: profile.track,
        profile_source: 'roster',
        department: person.title === 'HR Clerk' ? 'Administration' : 'Logistics',
        team: person.team,
        industry: 'BPO / Logistics',
        manager_email: supervisorEmailFor(person.team),
        is_active: true,
        check_in_enabled: true,
        preferred_channel: 'both',
        web_access_token: crypto.randomUUID(),
        source_system: 'manual',
        created_by_email: driverEmail,
      });
      rosterRecords.push({ ...person, email, ic, profile });

      if (account) {
        await svc.entities.EmployeeAssignment.create({
          client_id: clientId,
          employee_email: email,
          employee_name: person.name,
          employee_type: 'ic_roster',
          ic_roster_id: ic.id,
          customer_account_id: account.id,
          customer_account_name: account.name,
          role_on_account: person.title,
          effective_from: daysAgo(180),
          is_active: true,
          shift_pattern: person.team,
        });
      }
    }

    // ── 8. Goals and KPIs the performance views read ───────────────────────
    const goals = [
      { title: 'Hold 90-day new-hire attrition on Apex Freight under 20%', department: 'Operations', progress: 45, goal_type: 'standard' },
      { title: 'Lift daily check-in participation to 85% across all four accounts', department: 'Operations', progress: 68, goal_type: 'okr_objective' },
      { title: 'Deliver the weekly customer scorecard for Apex Freight', department: 'Client', progress: 72, goal_type: 'standard' },
      { title: 'Onboard twelve frontline hires before the quarter closes', department: 'Administration', progress: 58, goal_type: 'standard' },
      { title: 'Close invoice reconciliation within three working days', department: 'Administration', progress: 81, goal_type: 'standard' },
      { title: 'Keep on-time ETA updates above 98% on Cobalt Last-Mile', department: 'Logistics', progress: 64, goal_type: 'standard' },
    ];
    for (const goal of goals) {
      await svc.entities.Goal.create({
        client_id: clientId,
        user_email: driverEmail,
        title: goal.title,
        description: `${goal.title} — agreed for this quarter.`,
        goal_type: goal.goal_type,
        timeframe_start: daysAgo(60),
        timeframe_end: daysAgo(-30),
        status: 'active',
        progress: goal.progress,
        visibility: 'shared',
        view_type: 'table',
        department: goal.department,
      });
    }

    const kpis = [
      { title: 'On-time ETA and status updates', department: 'Logistics', current: 93, target: 98, unit: '%', direction: 'higher_better' },
      { title: 'Exceptions escalated within deadline', department: 'Logistics', current: 88, target: 100, unit: '%', direction: 'higher_better' },
      { title: 'Voluntary attrition (trailing 12 months)', department: 'Operations', current: 34, target: 25, unit: '%', direction: 'lower_better' },
      { title: 'Daily check-in participation', department: 'Operations', current: 78, target: 85, unit: '%', direction: 'higher_better' },
    ];
    for (const kpi of kpis) {
      await svc.entities.KPI.create({
        client_id: clientId,
        title: kpi.title,
        description: `${kpi.title} across all four customer accounts.`,
        department: kpi.department,
        owner_email: driverEmail,
        current_value: kpi.current,
        target_value: kpi.target,
        unit: kpi.unit,
        direction: kpi.direction,
        status: 'active',
        visibility: 'shared',
        progress: kpi.direction === 'lower_better'
          ? clamp(Math.round((kpi.target / Math.max(kpi.current, 1)) * 100), 0, 100)
          : clamp(Math.round((kpi.current / kpi.target) * 100), 0, 100),
      });
    }

    // ── 9. Six weeks of evening check-ins ─────────────────────────────────
    const rosterHistory = weekdaysOfHistory(WEEKS_OF_HISTORY * 5);
    const driverHistory = weekdaysOfHistory(DRIVER_CHECK_IN_DAYS);
    const driverProfile = tierForTitle(taxonomy, 'BPO Manager');

    const people = [
      ...rosterRecords.map((r) => ({
        email: r.email,
        job_title: r.title,
        tier: r.profile.tier,
        track: r.profile.track,
        tierLabel: r.profile.tierLabel,
        trackLabel: r.profile.trackLabel,
        participation: r.participation,
        source: 'roster',
        account: r.account,
        dates: rosterHistory,
      })),
      // The leadership layer checks in too, so every level of the chart shows
      // who is engaged and who has gone quiet, not only the frontline.
      ...leadership.records.map((leader) => ({
        email: leader.email,
        job_title: leader.title,
        tier: leader.profile.tier,
        track: leader.profile.track,
        tierLabel: leader.profile.tierLabel,
        trackLabel: leader.profile.trackLabel,
        participation: leader.participation ?? 0.85,
        source: 'user',
        account: leader.account || null,
        dates: rosterHistory,
      })),
      {
        email: driverEmail,
        job_title: 'BPO Manager',
        tier: driverProfile.tier,
        track: driverProfile.track,
        tierLabel: driverProfile.tierLabel,
        trackLabel: driverProfile.trackLabel,
        participation: 0.95,
        source: 'user',
        account: 'apex',
        dates: driverHistory,
      },
    ];

    const checkIns = [];
    const lastCheckIn = {};
    for (const person of people) {
      const heaviness = HIGH_LOAD_ACCOUNTS.includes(person.account) ? 1 : 0.4;
      const questions = questionsFor(copiedQuestions, person);
      for (const date of person.dates) {
        if (hashUnit(`${person.email}|${date}|present`) > person.participation) continue;
        const scores = scoresFor(person, date, heaviness);
        const customAnswers = {};
        let previousText = '';
        for (const question of questions) {
          const answer = answerFor(question, person, date, heaviness, previousText, WELLBEING_ANSWERS);
          if (answer !== null && answer !== undefined) {
            customAnswers[question.question_key] = answer;
            if (typeof answer === 'string') previousText = answer;
          }
        }
        checkIns.push({
          client_id: clientId,
          user_email: person.email,
          check_in_type: 'evening',
          check_in_date: date,
          energy_score: scores.energy,
          confidence_score: scores.confidence,
          focus_score: scores.focus,
          load_score: scores.load,
          growth_score: scores.growth,
          evening_completed: true,
          evening_completed_at: `${date}T21:15:00.000Z`,
          custom_answers: customAnswers,
          custom_notes: {},
          audience_snapshot: {
            job_title: person.job_title,
            tier_id: person.tier,
            tier_label: person.tierLabel,
            track_id: person.track,
            track_label: person.trackLabel,
            source: person.source,
          },
        });
        if (!lastCheckIn[person.email] || date > lastCheckIn[person.email]) {
          lastCheckIn[person.email] = date;
        }
      }
    }
    for (let i = 0; i < checkIns.length; i += 100) {
      await svc.entities.DailyCheckIn.bulkCreate(checkIns.slice(i, i + 100));
    }

    // The roster's own last-check-in date is what the team chart reads, at every
    // level of the line rather than only on the frontline.
    const stamped = [...rosterRecords, ...leadership.records]
      .filter((r) => lastCheckIn[r.email])
      .map((r) => ({ id: r.ic.id, last_check_in_at: lastCheckIn[r.email] }));
    if (stamped.length) await svc.entities.ICRoster.bulkUpdate(stamped);

    // ── 10. One open decision and one closed one, so the ledger has history ─
    for (const item of INTERVENTIONS) {
      const account = accounts[item.account];
      await svc.entities.InterventionRecord.create({
        client_id: clientId,
        title: item.title,
        scope: item.scope,
        account_id: account.id,
        account_name: account.name,
        manager_email: driverEmail,
        intervention_type: item.intervention_type,
        start_date: item.status === 'completed' ? daysAgo(56) : daysAgo(21),
        end_date: item.status === 'completed' ? daysAgo(14) : null,
        owner_email: driverEmail,
        hypothesis: item.hypothesis,
        metric_key: item.metric_key,
        expected_effect_pct: item.expected_effect_pct,
        status: item.status,
        created_by_email: driverEmail,
      });
    }

    return Response.json({
      tenant: { id: clientId, name: demo.name, slug: DEMO_SLUG, created: createdTenant },
      mirrored_from: {
        id: source.id,
        name: source.name,
        package: source.package,
        check_in_type: source.settings?.check_in_config?.ic_automation_type,
        evening_send_time: source.settings?.check_in_config?.evening_send_time,
      },
      frontline_manager: driverEmail,
      cleared,
      created: {
        custom_questions: copiedQuestions.length,
        role_taxonomy: sourceTaxonomy ? 1 : 0,
        customer_accounts: ACCOUNTS.length,
        leadership: leadership.records.length,
        roster: ROSTER.length,
        employee_assignments: rosterRecords.filter((r) => r.account).length,
        goals: goals.length,
        kpis: kpis.length,
        check_ins: checkIns.length,
        interventions: INTERVENTIONS.length,
        workforce_assumption: 1,
        lih_configuration: 1,
      },
      walkthrough: {
        switch_organisation_to: demo.name,
        note:
          'Check-ins mirror the source tenant: evening only, opening at the configured evening send time, with custom KPI and wellbeing questions instead of Likert measures.',
      },
    });
  } catch (error) {
    console.error('seedBpoDemoTenant failed:', error);
    return Response.json({ error: error?.message || 'Failed to build the demo tenant' }, { status: 500 });
  }
}
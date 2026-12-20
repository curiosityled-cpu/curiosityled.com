import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizeScheduledTask } from '../../shared/scheduledTaskAuth.ts';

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

// ── Deterministic helpers (a re-run produces the same demo) ────────────────
function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return isoDate(d);
}

/** The last N weekdays, oldest first, excluding today so the demo can be run live. */
function weekdaysOfHistory(weekdays: number): string[] {
  const out: string[] = [];
  const cursor = new Date();
  cursor.setUTCHours(12, 0, 0, 0);
  let guard = 0;
  while (out.length < weekdays && guard < weekdays * 3) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) out.push(isoDate(cursor));
    guard++;
  }
  return out.reverse();
}

function tierForTitle(taxonomy: any, title: string) {
  const mapping = (taxonomy?.title_mappings || []).find((m: any) => m.title === title);
  const tiers = taxonomy?.tiers || [];
  const tracks = taxonomy?.tracks || [];
  const tierId = mapping?.tier_id || tiers[tiers.length - 1]?.id || '';
  const trackId = mapping?.track_id || '';
  return {
    tier: tierId,
    track: trackId,
    tierLabel: tiers.find((t: any) => t.id === tierId)?.label || '',
    trackLabel: tracks.find((t: any) => t.id === trackId)?.label || '',
  };
}

/** Which of the tenant's custom questions this role actually answers. */
function questionsFor(questions: any[], person: { job_title: string; tier: string; track: string }): any[] {
  return questions
    .filter((q) => {
      if (q.is_active === false) return false;
      if (q.applies_to && !['both', 'evening', 'ic'].includes(q.applies_to)) return false;
      const titles = q.target_titles || [];
      if (titles.length) return titles.includes(person.job_title);
      const tiers = q.target_tiers || [];
      const tracks = q.target_tracks || [];
      if (tiers.length && !tiers.includes(person.tier)) return false;
      if (tracks.length && !tracks.includes(person.track)) return false;
      return true;
    })
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .slice(0, 6);
}

function answerFor(question: any, person: any, date: string, heaviness: number, previousText: string): any {
  const seed = `${person.email}|${question.question_key}|${date}`;
  if (question.response_type === 'number') {
    const due = 10 + Math.round(hashUnit(`${seed}|due`) * 28);
    // Heavier shifts drift further below the target the question carries.
    const ceiling = 0.97 - heaviness * 0.14;
    const floor = Math.max(0.62, ceiling - 0.22);
    const quality = floor + hashUnit(`${seed}|quality`) * (ceiling - floor);
    return Math.round(due * quality);
  }
  if (question.response_type === 'text') {
    let index = Math.floor(hashUnit(seed) * WELLBEING_ANSWERS.length);
    // Two questions answered in the same check-in should never read identically.
    if (WELLBEING_ANSWERS[index] === previousText) {
      index = (index + 1) % WELLBEING_ANSWERS.length;
    }
    return WELLBEING_ANSWERS[index];
  }
  const options = question.anchored_choices_options || [];
  if (options.length) return options[Math.floor(hashUnit(seed) * options.length)];
  return null;
}

function scoresFor(person: any, date: string, heaviness: number) {
  const seed = `${person.email}|${date}`;
  const load = clamp(Math.round(2.4 + heaviness * 1.9 + (hashUnit(`${seed}|l`) - 0.5) * 1.2), 1, 5);
  const energy = clamp(Math.round(4.4 - heaviness * 1.1 - load * 0.22 + (hashUnit(`${seed}|e`) - 0.5) * 1.1), 1, 5);
  const confidence = clamp(Math.round(3.7 - heaviness * 0.5 + (hashUnit(`${seed}|c`) - 0.5) * 1.2), 1, 5);
  const focus = clamp(Math.round(3.8 - heaviness * 0.7 + (hashUnit(`${seed}|f`) - 0.5) * 1.2), 1, 5);
  const growth = clamp(Math.round(3.5 + (hashUnit(`${seed}|g`) - 0.5) * 1.4), 1, 5);
  return { load, energy, confidence, focus, growth };
}

function slugify(value: string): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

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
    if (sourceTaxonomy) {
      await svc.entities.RoleTaxonomy.create({
        client_id: clientId,
        description: sourceTaxonomy.description,
        tiers: sourceTaxonomy.tiers || [],
        tracks: sourceTaxonomy.tracks || [],
        title_mappings: sourceTaxonomy.title_mappings || [],
        updated_by_email: driverEmail,
        updated_at: new Date().toISOString(),
      });
    }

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

    const taxonomy = sourceTaxonomy || { tiers: [], tracks: [], title_mappings: [] };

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
        manager_email: driverEmail,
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
    for (const person of people) {
      const heaviness = HIGH_LOAD_ACCOUNTS.includes(person.account) ? 1 : 0.4;
      const questions = questionsFor(copiedQuestions, person);
      for (const date of person.dates) {
        if (hashUnit(`${person.email}|${date}|present`) > person.participation) continue;
        const scores = scoresFor(person, date, heaviness);
        const customAnswers = {};
        let previousText = '';
        for (const question of questions) {
          const answer = answerFor(question, person, date, heaviness, previousText);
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
      }
    }
    for (let i = 0; i < checkIns.length; i += 100) {
      await svc.entities.DailyCheckIn.bulkCreate(checkIns.slice(i, i + 100));
    }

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
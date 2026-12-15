/**
 * getWorkforceExposure — Phase 6 of the Hub: what the leadership signal costs.
 *
 * Participation and load are behaviours. An executive cannot act on a
 * behaviour; they can act on a number of seats and dollars. This returns, for
 * the resolved tenant, the same observations the Hub already shows, priced
 * against the tenant's own assumptions:
 *
 *   accounts      one row per customer account — participation and its change
 *                 on the previous fortnight, new-hire concentration, manager
 *                 span, risk index, projected attrition, cost at risk, and the
 *                 account's contractual attrition ceiling where one is recorded.
 *   cohorts       new hires against tenured people, because the first 90 days
 *                 is where BPO attrition is decided.
 *   supervisors   one row per manager — span, team participation, team load and
 *                 the team's exposure. The manager is the mechanism, so the
 *                 manager is the row.
 *
 * Rules this keeps:
 *   - Every driver and every assumption is returned with the figure, so a cost
 *     can always be traced to the model that produced it. Nothing is hidden.
 *   - A driver with no data is excluded and the weights renormalised; an
 *     account without a labour feed is never treated as risk-free.
 *   - Group shares stay behind the same minimum group size the rest of
 *     organisation reporting uses (n >= 5). No answer, score or note leaves
 *     this function and no person is ever scored.
 *
 * Organisation reporting roles only.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';
import { dayKey, rowsOf, pct, isLiveAssignment, lower } from '../../shared/accountSignalReads.ts';
import { resolveAssumptions, computeExposure, contractStatus } from '../../shared/workforceExposure.ts';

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

const MIN_GROUP_SIZE = 5;
const RECENT_DAYS = 14;
const PRIOR_DAYS = 28;
const NEW_HIRE_DAYS = 90;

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
    const today = dayKey(0);
    const recentSince = dayKey(RECENT_DAYS - 1);
    const priorSince = dayKey(PRIOR_DAYS - 1);
    const newHireSince = dayKey(NEW_HIRE_DAYS);

    const [accountsRaw, assignmentsRaw, rosterRaw, checkInsRaw, usersRaw, assumptionsRaw, interventionsRaw] =
      await Promise.all([
        svc.entities.CustomerAccount.filter({ client_id: clientId }, '-created_date', 200).catch(() => []),
        svc.entities.EmployeeAssignment.filter({ client_id: clientId }, '-created_date', 3000).catch(() => []),
        svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 3000).catch(() => []),
        svc.entities.DailyCheckIn
          .filter({ client_id: clientId, check_in_date: { $gte: priorSince } }, '-check_in_date', 8000)
          .catch(() => []),
        svc.entities.User.list(1000).catch(() => []),
        svc.entities.WorkforceAssumption.filter({ client_id: clientId }, '-updated_at', 5).catch(() => []),
        svc.entities.InterventionRecord.filter({ client_id: clientId }, '-start_date', 500).catch(() => []),
      ]);

    const accounts = rowsOf(accountsRaw);
    const assignments = rowsOf(assignmentsRaw).filter((a) => isLiveAssignment(a, today));
    const roster = rowsOf(rosterRaw).filter((r) => r && r.is_active !== false);
    const checkIns = rowsOf(checkInsRaw).filter((r) => r?.check_in_date && r.check_in_date >= priorSince);
    const users = rowsOf(usersRaw).filter((u) => !u?.client_id || u.client_id === clientId);
    const assumptionRow = rowsOf(assumptionsRaw)[0] || null;
    const interventions = rowsOf(interventionsRaw);

    const assumptions = resolveAssumptions(assumptionRow);

    // ── Joins ────────────────────────────────────────────────────────────────
    const recentByEmail = new Map<string, any[]>();
    const priorByEmail = new Map<string, any[]>();
    checkIns.forEach((r: any) => {
      const email = lower(r?.user_email);
      if (!email) return;
      const bucket = String(r.check_in_date) >= recentSince ? recentByEmail : priorByEmail;
      if (!bucket.has(email)) bucket.set(email, []);
      bucket.get(email)!.push(r);
    });

    // A seat's start is the earliest live assignment on any account, falling
    // back to the person's own start date. That is the tenure the model needs.
    const startByEmail = new Map<string, string>();
    assignments.forEach((a: any) => {
      const email = lower(a?.employee_email);
      const from = a?.effective_from ? String(a.effective_from).slice(0, 10) : null;
      if (!email || !from) return;
      const current = startByEmail.get(email);
      if (!current || from < current) startByEmail.set(email, from);
    });
    users.forEach((u: any) => {
      const email = lower(u?.email);
      const start = u?.start_date ? String(u.start_date).slice(0, 10) : null;
      if (email && start && !startByEmail.has(email)) startByEmail.set(email, start);
    });

    const managerByEmail = new Map<string, string>();
    roster.forEach((r: any) => {
      const email = lower(r?.email);
      const manager = lower(r?.manager_email);
      if (email && manager) managerByEmail.set(email, manager);
    });
    users.forEach((u: any) => {
      const email = lower(u?.email);
      const manager = lower(u?.manager_email);
      if (email && manager && !managerByEmail.has(email)) managerByEmail.set(email, manager);
    });

    const nameByEmail = new Map<string, string>();
    users.forEach((u: any) => {
      const email = lower(u?.email);
      if (email) nameByEmail.set(email, u.full_name || email);
    });
    roster.forEach((r: any) => {
      const email = lower(r?.email);
      if (email && !nameByEmail.has(email)) nameByEmail.set(email, r.name || email);
    });

    const assignmentsByAccount = new Map<string, any[]>();
    assignments.forEach((a: any) => {
      const key = String(a?.customer_account_id || '');
      if (!key) return;
      if (!assignmentsByAccount.has(key)) assignmentsByAccount.set(key, []);
      assignmentsByAccount.get(key)!.push(a);
    });

    const activeInterventionsByAccount = new Map<string, number>();
    const activeInterventionsByManager = new Map<string, number>();
    interventions
      .filter((i: any) => i?.status === 'planned' || i?.status === 'active')
      .forEach((i: any) => {
        const accountId = String(i?.account_id || '');
        const manager = lower(i?.manager_email);
        if (accountId) activeInterventionsByAccount.set(accountId, (activeInterventionsByAccount.get(accountId) || 0) + 1);
        if (manager) activeInterventionsByManager.set(manager, (activeInterventionsByManager.get(manager) || 0) + 1);
      });

    /** One population, read exactly the same way wherever it appears. */
    const readScope = (emails: string[]) => {
      const unique = [...new Set(emails.map(lower).filter(Boolean))];
      const headcount = unique.length;
      const recentPeople = unique.filter((e) => recentByEmail.has(e));
      const priorPeople = unique.filter((e) => priorByEmail.has(e));
      const participation = pct(recentPeople.length, headcount);
      const priorParticipation = pct(priorPeople.length, headcount);

      const knownTenure = unique.filter((e) => startByEmail.has(e));
      const newHires = knownTenure.filter((e) => (startByEmail.get(e) || '') >= newHireSince);

      const managers = [...new Set(unique.map((e) => managerByEmail.get(e)).filter(Boolean))] as string[];
      const span = managers.length ? Math.round((headcount / managers.length) * 10) / 10 : null;

      const loadRows = recentPeople
        .flatMap((e) => recentByEmail.get(e) || [])
        .filter((r) => typeof r.load_score === 'number');
      const highLoad =
        recentPeople.length >= MIN_GROUP_SIZE && loadRows.length
          ? pct(loadRows.filter((r) => r.load_score >= 4).length, loadRows.length)
          : null;

      return {
        headcount,
        participating: recentPeople.length,
        participation_pct: participation,
        prior_participation_pct: priorParticipation,
        participation_delta:
          participation != null && priorParticipation != null ? participation - priorParticipation : null,
        new_hires: newHires.length,
        tenure_known: knownTenure.length,
        new_hire_share: knownTenure.length ? newHires.length / knownTenure.length : null,
        managers,
        span,
        high_load_pct: highLoad,
        people: unique,
      };
    };

    const accountRows = accounts.map((account: any) => {
      const rows = assignmentsByAccount.get(account.id) || [];
      const scope = readScope(rows.map((a: any) => a.employee_email));
      const exposure = computeExposure({
        headcount: scope.headcount,
        participation_pct: scope.participation_pct,
        prior_participation_pct: scope.prior_participation_pct,
        new_hire_share: scope.new_hire_share,
        high_load_pct: scope.high_load_pct,
        span: scope.span,
        assumptions,
        replacement_cost: account.replacement_cost_override ?? null,
      });

      const contract = contractStatus({
        leavers: typeof account.voluntary_leavers_12m === 'number' ? account.voluntary_leavers_12m : null,
        headcount:
          typeof account.contract_headcount === 'number' && account.contract_headcount > 0
            ? account.contract_headcount
            : scope.headcount,
        threshold_pct:
          typeof account.contract_attrition_threshold_pct === 'number'
            ? account.contract_attrition_threshold_pct
            : assumptions.contract_attrition_threshold_pct,
      });

      return {
        account_id: account.id,
        name: account.name || 'Unnamed account',
        status: account.status || 'active',
        industry: account.industry || null,
        headcount: scope.headcount,
        participating_14d: scope.participating,
        participation_pct: scope.participation_pct,
        prior_participation_pct: scope.prior_participation_pct,
        participation_delta: scope.participation_delta,
        new_hires: scope.new_hires,
        tenure_known: scope.tenure_known,
        new_hire_share_pct: scope.new_hire_share == null ? null : Math.round(scope.new_hire_share * 100),
        managers: scope.managers.length,
        span: scope.span,
        high_load_pct: scope.high_load_pct,
        active_interventions: activeInterventionsByAccount.get(account.id) || 0,
        ...exposure,
        contract,
      };
    });

    accountRows.sort((a, b) => (b.cost_at_risk || 0) - (a.cost_at_risk || 0));

    // ── Organisation level ───────────────────────────────────────────────────
    const allAssigned = [...new Set(assignments.map((a: any) => lower(a.employee_email)).filter(Boolean))];
    const orgScope = readScope(allAssigned);
    const orgExposure = computeExposure({
      headcount: orgScope.headcount,
      participation_pct: orgScope.participation_pct,
      prior_participation_pct: orgScope.prior_participation_pct,
      new_hire_share: orgScope.new_hire_share,
      high_load_pct: orgScope.high_load_pct,
      span: orgScope.span,
      assumptions,
    });

    // ── Cohorts: the first 90 days against everyone else ─────────────────────
    const newHireEmails = allAssigned.filter((e) => (startByEmail.get(e) || '') >= newHireSince);
    const tenuredEmails = allAssigned.filter((e) => startByEmail.has(e) && (startByEmail.get(e) || '') < newHireSince);
    const newHireScope = readScope(newHireEmails);
    const tenuredScope = readScope(tenuredEmails);

    const cohorts = {
      tenure_known: orgScope.tenure_known,
      new_hire: {
        headcount: newHireScope.headcount,
        participating_14d: newHireScope.participating,
        participation_pct: newHireScope.participation_pct,
        high_load_pct: newHireScope.high_load_pct,
        distribution_allowed: newHireScope.participating >= MIN_GROUP_SIZE,
        reason:
          newHireScope.participating >= MIN_GROUP_SIZE
            ? null
            : newHireScope.headcount === 0
              ? 'Nobody started in the last 90 days.'
              : `Only ${newHireScope.participating} new ${newHireScope.participating === 1 ? 'hire has' : 'hires have'} checked in — ${MIN_GROUP_SIZE} are needed before load is shown.`,
      },
      tenured: {
        headcount: tenuredScope.headcount,
        participating_14d: tenuredScope.participating,
        participation_pct: tenuredScope.participation_pct,
        high_load_pct: tenuredScope.high_load_pct,
        distribution_allowed: tenuredScope.participating >= MIN_GROUP_SIZE,
        reason:
          tenuredScope.participating >= MIN_GROUP_SIZE
            ? null
            : tenuredScope.headcount === 0
              ? 'Nobody has more than 90 days of tenure recorded.'
              : `Only ${tenuredScope.participating} tenured ${tenuredScope.participating === 1 ? 'person has' : 'people have'} checked in — ${MIN_GROUP_SIZE} are needed before load is shown.`,
      },
    };

    // ── Supervisors: the manager is the mechanism ────────────────────────────
    const byManager = new Map<string, string[]>();
    allAssigned.forEach((email) => {
      const manager = managerByEmail.get(email);
      if (!manager) return;
      if (!byManager.has(manager)) byManager.set(manager, []);
      byManager.get(manager)!.push(email);
    });

    const accountNameById = new Map<string, string>(accounts.map((a: any) => [a.id, a.name || 'Unnamed account']));
    const accountsByEmail = new Map<string, Set<string>>();
    assignments.forEach((a: any) => {
      const email = lower(a?.employee_email);
      const accountId = String(a?.customer_account_id || '');
      if (!email || !accountId) return;
      if (!accountsByEmail.has(email)) accountsByEmail.set(email, new Set());
      accountsByEmail.get(email)!.add(accountId);
    });

    const supervisors = [...byManager.entries()]
      .map(([managerEmail, emails]) => {
        const scope = readScope(emails);
        const exposure = computeExposure({
          headcount: scope.headcount,
          participation_pct: scope.participation_pct,
          prior_participation_pct: scope.prior_participation_pct,
          new_hire_share: scope.new_hire_share,
          high_load_pct: scope.high_load_pct,
          span: scope.headcount,
          assumptions,
        });
        const accountIds = new Set<string>();
        emails.forEach((e) => (accountsByEmail.get(e) || new Set()).forEach((id) => accountIds.add(id)));

        return {
          manager_email: managerEmail,
          manager_name: nameByEmail.get(managerEmail) || managerEmail,
          span: scope.headcount,
          accounts: [...accountIds].map((id) => accountNameById.get(id)).filter(Boolean).slice(0, 3),
          account_count: accountIds.size,
          participating_14d: scope.participating,
          participation_pct: scope.participation_pct,
          participation_delta: scope.participation_delta,
          high_load_pct: scope.high_load_pct,
          active_interventions: activeInterventionsByManager.get(managerEmail) || 0,
          risk_index: exposure.risk_index,
          band: exposure.band,
          projected_attrition_pct: exposure.projected_attrition_pct,
          cost_at_risk: exposure.cost_at_risk,
        };
      })
      .sort((a, b) => (b.risk_index || 0) - (a.risk_index || 0))
      .slice(0, 30);

    const withContract = accountRows.filter((a) => a.contract.status !== 'unknown');
    const totals = {
      cost_at_risk: accountRows.reduce((sum, a) => sum + (a.cost_at_risk || 0), 0),
      accounts: accountRows.length,
      accounts_high: accountRows.filter((a) => a.band === 'high').length,
      contracts_breached: withContract.filter((a) => a.contract.status === 'breached').length,
      contracts_approaching: withContract.filter((a) => a.contract.status === 'approaching').length,
      contracts_measured: withContract.length,
      active_interventions: interventions.filter((i: any) => i?.status === 'planned' || i?.status === 'active').length,
    };

    return Response.json({
      client_id: clientId,
      min_group_size: MIN_GROUP_SIZE,
      windows: { recent_days: RECENT_DAYS, prior_days: PRIOR_DAYS, new_hire_days: NEW_HIRE_DAYS },
      assumptions,
      org: {
        ...orgScope,
        people: undefined,
        ...orgExposure,
      },
      cohorts,
      accounts: accountRows,
      supervisors,
      totals,
      sources: {
        accounts: accounts.length,
        active_assignments: assignments.length,
        roster: roster.length,
        check_ins_28d: checkIns.length,
        people_assigned: allAssigned.length,
        managers: byManager.size,
        interventions: interventions.length,
        assumptions_configured: assumptions.configured,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Could not load workforce exposure' },
      { status: 500 },
    );
  }
}
/**
 * getAccountEffectiveness — leadership signals joined to the operational layer.
 *
 * The Hub could say how a manager was doing, and nothing about what they were
 * doing it on. This returns, for the resolved tenant, each customer account with
 * two deliberately separate readings:
 *
 *   leadership   participation and (where the group is large enough) the
 *                aggregate distribution of check-in measures among the people
 *                assigned to that account.
 *   operational  recorded labour from Homebase — hours, people with hours,
 *                hours per person. Workload, never a wellbeing measure.
 *
 * The two are returned in separate objects and never combined into one score:
 * workload explains context, it does not excuse or explain away an answer a
 * person gave privately.
 *
 * Privacy: participation counts carry no answer content, so they are always
 * returned. Measure distributions stay behind the same minimum group size the
 * rest of organisation reporting uses (n >= 5) and never carry a name.
 *
 * Accessible by organisation reporting roles only. Never returns names.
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

const MIN_GROUP_SIZE = 5;
const CHECKIN_WINDOW_DAYS = 14;
const LABOR_WINDOW_DAYS = 28;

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

/** An assignment counts when it is flagged active and today sits inside its dates. */
function isLiveAssignment(a: any, today: string): boolean {
  if (!a) return false;
  if (a.is_active === false) return false;
  const from = a.effective_from ? String(a.effective_from).slice(0, 10) : null;
  const to = a.effective_to ? String(a.effective_to).slice(0, 10) : null;
  if (from && from > today) return false;
  if (to && to < today) return false;
  return true;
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
    const today = dayKey(0);
    const checkInSince = dayKey(CHECKIN_WINDOW_DAYS);
    const laborSince = dayKey(LABOR_WINDOW_DAYS);

    const [accountsRaw, assignmentsRaw, rosterRaw, checkInsRaw, employeesRaw, laborRaw] = await Promise.all([
      svc.entities.CustomerAccount.filter({ client_id: clientId }, '-created_date', 200).catch(() => []),
      svc.entities.EmployeeAssignment.filter({ client_id: clientId }, '-created_date', 2000).catch(() => []),
      svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 2000).catch(() => []),
      svc.entities.DailyCheckIn
        .filter({ client_id: clientId, check_in_date: { $gte: checkInSince } }, '-check_in_date', 5000)
        .catch(() => []),
      svc.entities.HomebaseEmployee.filter({ client_id: clientId }, '-synced_at', 2000).catch(() => []),
      svc.entities.HomebaseLaborRecord
        .filter({ client_id: clientId, work_date: { $gte: laborSince } }, '-work_date', 5000)
        .catch(() => []),
    ]);

    const accounts = rowsOf(accountsRaw);
    const assignments = rowsOf(assignmentsRaw).filter((a) => isLiveAssignment(a, today));
    const roster = rowsOf(rosterRaw).filter((r) => r && r.is_active !== false);
    const checkIns = rowsOf(checkInsRaw).filter((r) => r?.check_in_date && r.check_in_date >= checkInSince);
    const employees = rowsOf(employeesRaw);
    const labor = rowsOf(laborRaw).filter((r) => r?.work_date && r.work_date >= laborSince);

    // Homebase identifies a person by an external id, the app by email. The
    // employee row is the one place both exist, so it is the join.
    const externalByEmail = new Map<string, string>();
    employees.forEach((e: any) => {
      const email = String(e?.email || '').toLowerCase();
      const external = String(e?.external_id || '');
      if (email && external) externalByEmail.set(email, external);
    });
    const hoursByExternal = new Map<string, number>();
    labor.forEach((r: any) => {
      const external = String(r?.employee_external_id || '');
      if (!external) return;
      hoursByExternal.set(external, (hoursByExternal.get(external) || 0) + (Number(r?.total_hours) || 0));
    });

    const checkInsByEmail = new Map<string, any[]>();
    checkIns.forEach((r: any) => {
      const email = String(r?.user_email || '').toLowerCase();
      if (!email) return;
      if (!checkInsByEmail.has(email)) checkInsByEmail.set(email, []);
      checkInsByEmail.get(email)!.push(r);
    });

    // ── Per account ──────────────────────────────────────────────────────────
    const assignmentsByAccount = new Map<string, any[]>();
    assignments.forEach((a: any) => {
      const key = String(a?.customer_account_id || '');
      if (!key) return;
      if (!assignmentsByAccount.has(key)) assignmentsByAccount.set(key, []);
      assignmentsByAccount.get(key)!.push(a);
    });

    const accountRows = accounts.map((account: any) => {
      const rows = assignmentsByAccount.get(account.id) || [];
      const emails = new Set(rows.map((a) => String(a.employee_email || '').toLowerCase()).filter(Boolean));
      const rosterOnly = rows.filter((a) => a.employee_type === 'ic_roster').length;
      const registered = rows.filter((a) => a.employee_type !== 'ic_roster').length;

      const peopleWithCheckIns = [...emails].filter((e) => checkInsByEmail.has(e));
      const theirRows = peopleWithCheckIns.flatMap((e) => checkInsByEmail.get(e) || []);
      const energyRows = theirRows.filter((r) => typeof r.energy_score === 'number');
      const loadRows = theirRows.filter((r) => typeof r.load_score === 'number');

      const distributionAllowed = peopleWithCheckIns.length >= MIN_GROUP_SIZE;
      const reason = distributionAllowed
        ? null
        : peopleWithCheckIns.length === 0
          ? 'Nobody assigned to this account has checked in during the last 14 days.'
          : `Only ${peopleWithCheckIns.length} ${peopleWithCheckIns.length === 1 ? 'person has' : 'people have'} checked in during the last 14 days — ${MIN_GROUP_SIZE} are needed before answers are shown as a distribution.`;

      const externals = [...emails].map((e) => externalByEmail.get(e)).filter(Boolean) as string[];
      const laborHours = externals.reduce((sum, ext) => sum + (hoursByExternal.get(ext) || 0), 0);
      const peopleWithHours = externals.filter((ext) => (hoursByExternal.get(ext) || 0) > 0).length;

      return {
        account_id: account.id,
        name: account.name || 'Unnamed account',
        industry: account.industry || null,
        status: account.status || 'active',
        leadership: {
          people_assigned: emails.size,
          roster_only: rosterOnly,
          registered: registered,
          participating_14d: peopleWithCheckIns.length,
          participation_pct: pct(peopleWithCheckIns.length, emails.size),
          check_ins_14d: theirRows.length,
          distribution_allowed: distributionAllowed,
          reason,
          stretched_pct:
            distributionAllowed && energyRows.length
              ? pct(energyRows.filter((r) => r.energy_score <= 2).length, energyRows.length)
              : null,
          high_load_pct:
            distributionAllowed && loadRows.length
              ? pct(loadRows.filter((r) => r.load_score >= 4).length, loadRows.length)
              : null,
        },
        operational: {
          labor_connected: employees.length > 0,
          labor_hours_28d: employees.length > 0 ? Math.round(laborHours * 10) / 10 : null,
          people_with_hours: employees.length > 0 ? peopleWithHours : null,
          hours_per_person:
            employees.length > 0 && peopleWithHours > 0 ? Math.round((laborHours / peopleWithHours) * 10) / 10 : null,
        },
      };
    });

    accountRows.sort((a, b) => b.leadership.people_assigned - a.leadership.people_assigned);

    // ── Manager workload ─────────────────────────────────────────────────────
    // A roster identity carries its manager. Their workload is the people they
    // hold and the hours those people recorded — context for reading their
    // leadership signals, never a substitute for them.
    const accountNameById = new Map<string, string>(accounts.map((a: any) => [a.id, a.name || 'Unnamed account']));
    const accountIdByEmail = new Map<string, Set<string>>();
    assignments.forEach((a: any) => {
      const email = String(a?.employee_email || '').toLowerCase();
      const accountId = String(a?.customer_account_id || '');
      if (!email || !accountId) return;
      if (!accountIdByEmail.has(email)) accountIdByEmail.set(email, new Set());
      accountIdByEmail.get(email)!.add(accountId);
    });

    const managersByEmail = new Map<string, any[]>();
    roster.forEach((r: any) => {
      const manager = String(r?.manager_email || '').toLowerCase();
      if (!manager) return;
      if (!managersByEmail.has(manager)) managersByEmail.set(manager, []);
      managersByEmail.get(manager)!.push(r);
    });

    const managerRows = [...managersByEmail.entries()]
      .map(([managerEmail, people]) => {
        const emails = people.map((p: any) => String(p?.email || '').toLowerCase()).filter(Boolean);
        const participating = emails.filter((e) => checkInsByEmail.has(e)).length;
        const accountIds = new Set<string>();
        emails.forEach((e) => {
          (accountIdByEmail.get(e) || new Set()).forEach((id) => accountIds.add(id));
        });
        const externals = emails.map((e) => externalByEmail.get(e)).filter(Boolean) as string[];
        const hours = externals.reduce((sum, ext) => sum + (hoursByExternal.get(ext) || 0), 0);
        const withHours = externals.filter((ext) => (hoursByExternal.get(ext) || 0) > 0).length;

        return {
          manager_email: managerEmail,
          people: people.length,
          accounts: [...accountIds].map((id) => accountNameById.get(id)).filter(Boolean).slice(0, 4),
          account_count: accountIds.size,
          participating_14d: participating,
          participation_pct: pct(participating, people.length),
          labor_hours_28d: employees.length > 0 ? Math.round(hours * 10) / 10 : null,
          hours_per_person:
            employees.length > 0 && withHours > 0 ? Math.round((hours / withHours) * 10) / 10 : null,
        };
      })
      .sort((a, b) => b.people - a.people)
      .slice(0, 25);

    return Response.json({
      client_id: clientId,
      min_group_size: MIN_GROUP_SIZE,
      check_in_window_days: CHECKIN_WINDOW_DAYS,
      labor_window_days: LABOR_WINDOW_DAYS,
      accounts: accountRows,
      managers: managerRows,
      sources: {
        accounts: accounts.length,
        active_assignments: assignments.length,
        roster: roster.length,
        check_ins_14d: checkIns.length,
        homebase_connected: employees.length > 0,
        labor_records_28d: labor.length,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Could not load account effectiveness' },
      { status: 500 },
    );
  }
}
/**
 * getAccountTeamDrilldown — Phase 5 of the Hub: one level below the summaries.
 *
 * The account card can say how an account is doing and the manager table can
 * say how loaded a manager is. Neither can answer "who is actually on this
 * account, and who leads them" or "what is this manager's team, across every
 * account they touch". This returns exactly that, in one tenant-resolved call:
 *
 *   kind: 'account'  → the people on a customer account, the managers who lead
 *                      them, the roles they hold there, and the workload they
 *                      carried. Each manager is a doorway into their team.
 *   kind: 'team'     → one manager's people across every account, with the
 *                      accounts those people are assigned to.
 *
 * Privacy: participation (whether someone checked in, and on which day) is not
 * answer content, so it is returned per person. Measure distributions stay
 * behind the same minimum group size as the rest of organisation reporting
 * (n >= 5) and are only ever aggregate. No answer text, score or note leaves
 * this function, and no person is ever scored.
 *
 * Accessible by organisation reporting roles only.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';
import { dayKey, windowDays, rowsOf, pct, isLiveAssignment, lower } from '../../shared/accountSignalReads.ts';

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
    const kind = body?.kind === 'team' ? 'team' : 'account';
    const id = lower(body?.id);
    if (!id) return Response.json({ error: 'A drill-down id is required' }, { status: 400 });

    const tenant = await resolveActiveClient(base44, user, body?.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);

    const clientId = tenant.client_id || '';
    if (!clientId) return Response.json({ error: 'No client linked to your account' }, { status: 403 });

    const svc = base44.asServiceRole;
    const today = dayKey(0);
    const checkInSince = dayKey(CHECKIN_WINDOW_DAYS);
    const laborSince = dayKey(LABOR_WINDOW_DAYS);

    const [accountsRaw, assignmentsRaw, rosterRaw, checkInsRaw, employeesRaw, laborRaw, usersRaw] =
      await Promise.all([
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
        svc.entities.User.list(500).catch(() => []),
      ]);

    const accounts = rowsOf(accountsRaw);
    const assignments = rowsOf(assignmentsRaw).filter((a) => isLiveAssignment(a, today));
    const roster = rowsOf(rosterRaw).filter((r) => r && r.is_active !== false);
    const checkIns = rowsOf(checkInsRaw).filter((r) => r?.check_in_date && r.check_in_date >= checkInSince);
    const employees = rowsOf(employeesRaw);
    const labor = rowsOf(laborRaw).filter((r) => r?.work_date && r.work_date >= laborSince);
    // Legacy rows written before tenant stamping carry no client_id; they stay
    // readable for this tenant, while another tenant's rows never appear.
    const users = rowsOf(usersRaw).filter((u) => !u?.client_id || u.client_id === clientId);

    // ── Joins ────────────────────────────────────────────────────────────────
    const externalByEmail = new Map<string, string>();
    employees.forEach((e: any) => {
      const email = lower(e?.email);
      const external = String(e?.external_id || '');
      if (email && external) externalByEmail.set(email, external);
    });
    const hoursByExternal = new Map<string, number>();
    labor.forEach((r: any) => {
      const external = String(r?.employee_external_id || '');
      if (!external) return;
      hoursByExternal.set(external, (hoursByExternal.get(external) || 0) + (Number(r?.total_hours) || 0));
    });

    const rosterByEmail = new Map<string, any>();
    roster.forEach((r: any) => {
      const email = lower(r?.email);
      if (email) rosterByEmail.set(email, r);
    });
    const userByEmail = new Map<string, any>();
    users.forEach((u: any) => {
      const email = lower(u?.email);
      if (email) userByEmail.set(email, u);
    });

    const checkInsByEmail = new Map<string, any[]>();
    checkIns.forEach((r: any) => {
      const email = lower(r?.user_email);
      if (!email) return;
      if (!checkInsByEmail.has(email)) checkInsByEmail.set(email, []);
      checkInsByEmail.get(email)!.push(r);
    });

    const accountNameById = new Map<string, string>(
      accounts.map((a: any) => [a.id, a.name || 'Unnamed account']),
    );
    const accountIdByEmail = new Map<string, Set<string>>();
    assignments.forEach((a: any) => {
      const email = lower(a?.employee_email);
      const accountId = String(a?.customer_account_id || '');
      if (!email || !accountId) return;
      if (!accountIdByEmail.has(email)) accountIdByEmail.set(email, new Set());
      accountIdByEmail.get(email)!.add(accountId);
    });

    const laborConnected = employees.length > 0;

    const hoursFor = (email: string) => {
      const external = externalByEmail.get(email);
      return external ? hoursByExternal.get(external) || 0 : 0;
    };

    const displayName = (email: string) =>
      userByEmail.get(email)?.full_name || rosterByEmail.get(email)?.name || email;

    const managerOf = (email: string) =>
      lower(rosterByEmail.get(email)?.manager_email || userByEmail.get(email)?.manager_email);

    /** One person, read without touching a single answer they gave. */
    const personCard = (email: string) => {
      const rows = checkInsByEmail.get(email) || [];
      const rosterRow = rosterByEmail.get(email);
      const userRow = userByEmail.get(email);
      const hours = hoursFor(email);
      return {
        email,
        name: displayName(email),
        role: rosterRow?.job_title || userRow?.current_role || 'Role not recorded',
        team: rosterRow?.team || userRow?.department || null,
        type: rosterRow && !userRow ? 'roster' : userRow ? 'registered' : 'unregistered',
        accounts: [...(accountIdByEmail.get(email) || new Set())]
          .map((accountId) => accountNameById.get(accountId))
          .filter(Boolean),
        participating_14d: rows.length > 0,
        check_ins_14d: rows.length,
        last_check_in: rows.length ? rows[0].check_in_date : null,
        hours_28d: laborConnected ? Math.round(hours * 10) / 10 : null,
      };
    };

    const timelineFor = (emails: string[]) => {
      const set = new Set(emails);
      const counts = new Map<string, number>();
      checkIns.forEach((r: any) => {
        const email = lower(r?.user_email);
        if (!set.has(email)) return;
        counts.set(r.check_in_date, (counts.get(r.check_in_date) || 0) + 1);
      });
      return windowDays(CHECKIN_WINDOW_DAYS).map((date) => ({ date, check_ins: counts.get(date) || 0 }));
    };

    const leadershipFor = (emails: string[]) => {
      const participating = emails.filter((e) => checkInsByEmail.has(e));
      const theirRows = participating.flatMap((e) => checkInsByEmail.get(e) || []);
      const energyRows = theirRows.filter((r) => typeof r.energy_score === 'number');
      const loadRows = theirRows.filter((r) => typeof r.load_score === 'number');
      const allowed = participating.length >= MIN_GROUP_SIZE;
      return {
        people: emails.length,
        participating_14d: participating.length,
        participation_pct: pct(participating.length, emails.length),
        check_ins_14d: theirRows.length,
        distribution_allowed: allowed,
        reason: allowed
          ? null
          : participating.length === 0
            ? 'Nobody here has checked in during the last 14 days.'
            : `Only ${participating.length} ${participating.length === 1 ? 'person has' : 'people have'} checked in during the last 14 days — ${MIN_GROUP_SIZE} are needed before answers are shown as a distribution.`,
        stretched_pct:
          allowed && energyRows.length
            ? pct(energyRows.filter((r) => r.energy_score <= 2).length, energyRows.length)
            : null,
        high_load_pct:
          allowed && loadRows.length
            ? pct(loadRows.filter((r) => r.load_score >= 4).length, loadRows.length)
            : null,
      };
    };

    const operationalFor = (emails: string[]) => {
      if (!laborConnected) {
        return { labor_connected: false, labor_hours_28d: null, people_with_hours: null, hours_per_person: null };
      }
      const hours = emails.reduce((sum, e) => sum + hoursFor(e), 0);
      const withHours = emails.filter((e) => hoursFor(e) > 0).length;
      return {
        labor_connected: true,
        labor_hours_28d: Math.round(hours * 10) / 10,
        people_with_hours: withHours,
        hours_per_person: withHours > 0 ? Math.round((hours / withHours) * 10) / 10 : null,
      };
    };

    const base = {
      kind,
      min_group_size: MIN_GROUP_SIZE,
      check_in_window_days: CHECKIN_WINDOW_DAYS,
      labor_window_days: LABOR_WINDOW_DAYS,
    };

    // ── Account drill-down ───────────────────────────────────────────────────
    if (kind === 'account') {
      const account = accounts.find((a: any) => lower(a.id) === id);
      if (!account) {
        return Response.json({ error: 'Account not found in this organisation' }, { status: 404 });
      }

      const rows = assignments.filter((a: any) => lower(a.customer_account_id) === id);
      const emails = [...new Set(rows.map((a: any) => lower(a.employee_email)).filter(Boolean))];

      // The managers leading the people here. One account is usually several
      // teams, so this is the level the account summary cannot show.
      const managersByEmail = new Map<string, string[]>();
      emails.forEach((email) => {
        const manager = managerOf(email);
        if (!manager) return;
        if (!managersByEmail.has(manager)) managersByEmail.set(manager, []);
        managersByEmail.get(manager)!.push(email);
      });

      const managers = [...managersByEmail.entries()]
        .map(([managerEmail, peopleEmails]) => {
          const participating = peopleEmails.filter((e) => checkInsByEmail.has(e)).length;
          const ops = operationalFor(peopleEmails);
          return {
            manager_email: managerEmail,
            manager_name: displayName(managerEmail),
            people: peopleEmails.length,
            participating_14d: participating,
            participation_pct: pct(participating, peopleEmails.length),
            hours_28d: ops.labor_hours_28d,
            hours_per_person: ops.hours_per_person,
          };
        })
        .sort((a, b) => b.people - a.people);

      const roleCounts = new Map<string, number>();
      rows.forEach((a: any) => {
        const role = String(a.role_on_account || '').trim() || 'Role not recorded';
        roleCounts.set(role, (roleCounts.get(role) || 0) + 1);
      });

      return Response.json({
        ...base,
        account: {
          account_id: account.id,
          name: account.name || 'Unnamed account',
          industry: account.industry || null,
          account_type: account.account_type || null,
          status: account.status || 'active',
          contact_name: account.contact_name || null,
          contact_email: account.contact_email || null,
          contract_start_date: account.contract_start_date || null,
          contract_end_date: account.contract_end_date || null,
          registered: rows.filter((a: any) => a.employee_type !== 'ic_roster').length,
          roster_only: rows.filter((a: any) => a.employee_type === 'ic_roster').length,
          leadership: leadershipFor(emails),
          operational: operationalFor(emails),
        },
        managers,
        roles: [...roleCounts.entries()]
          .map(([role, people]) => ({ role, people }))
          .sort((a, b) => b.people - a.people),
        people: emails.map(personCard).sort((a, b) => a.name.localeCompare(b.name)),
        timeline: timelineFor(emails),
      });
    }

    // ── Team drill-down: one manager's people, across every account ──────────
    const managerEmail = id;
    const directRoster = roster.filter((r: any) => lower(r.manager_email) === managerEmail);
    const directUsers = users.filter((u: any) => lower(u.manager_email) === managerEmail);
    const emails = [
      ...new Set(
        [
          ...directRoster.map((r: any) => lower(r.email)),
          ...directUsers.map((u: any) => lower(u.email)),
        ].filter((e) => e && e !== managerEmail),
      ),
    ];

    const accountsTouched = new Map<string, string[]>();
    emails.forEach((email) => {
      (accountIdByEmail.get(email) || new Set()).forEach((accountId) => {
        if (!accountsTouched.has(accountId)) accountsTouched.set(accountId, []);
        accountsTouched.get(accountId)!.push(email);
      });
    });

    return Response.json({
      ...base,
      team: {
        manager_email: managerEmail,
        manager_name: displayName(managerEmail),
        manager_role:
          userByEmail.get(managerEmail)?.current_role || rosterByEmail.get(managerEmail)?.job_title || null,
        app_users: directUsers.length,
        roster_people: directRoster.length,
        leadership: leadershipFor(emails),
        operational: operationalFor(emails),
        accounts: [...accountsTouched.entries()]
          .map(([accountId, peopleEmails]) => ({
            account_id: accountId,
            name: accountNameById.get(accountId) || 'Unnamed account',
            people: peopleEmails.length,
            hours_28d: operationalFor(peopleEmails).labor_hours_28d,
          }))
          .sort((a, b) => b.people - a.people),
      },
      people: emails.map(personCard).sort((a, b) => a.name.localeCompare(b.name)),
      timeline: timelineFor(emails),
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Could not load the drill-down' },
      { status: 500 },
    );
  }
}
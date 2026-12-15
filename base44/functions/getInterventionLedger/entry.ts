/**
 * getInterventionLedger — Phase 7 of the Hub: did the decision work?
 *
 * Every leadership intervention is recorded when it is decided, with the change
 * that was expected. This reads that record against what actually moved:
 *
 *   before   participation across the 14 days before the intervention started
 *   after    participation across the 14 days ending at its end date (or the
 *            most recent 14 days while it is still running)
 *   delta    the change in percentage points, and whether it met what was
 *            expected — an unmet expectation stays visible rather than being
 *            quietly reframed.
 *
 * The population is the intervention's own scope: an account's assigned people,
 * a manager's team, or the whole assigned organisation. Effect is measured on
 * participation or on the gated high-load share; never on an answer, a score or
 * a note, and never on a named person.
 *
 * Organisation reporting roles only.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';
import { dayKey, rowsOf, pct, isLiveAssignment, lower } from '../../shared/accountSignalReads.ts';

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
const WINDOW_DAYS = 14;
const LOOKBACK_DAYS = 180;

function shiftDay(date: string, days: number): string {
  const base = new Date(`${date}T00:00:00Z`).getTime();
  return new Date(base + days * 86400000).toISOString().slice(0, 10);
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
    const since = dayKey(LOOKBACK_DAYS);

    const interventionQuery: any = { client_id: clientId };
    if (body?.account_id) interventionQuery.account_id = String(body.account_id);
    if (body?.manager_email) interventionQuery.manager_email = lower(body.manager_email);

    const [interventionsRaw, accountsRaw, assignmentsRaw, rosterRaw, checkInsRaw, usersRaw] = await Promise.all([
      svc.entities.InterventionRecord.filter(interventionQuery, '-start_date', 300).catch(() => []),
      svc.entities.CustomerAccount.filter({ client_id: clientId }, '-created_date', 200).catch(() => []),
      svc.entities.EmployeeAssignment.filter({ client_id: clientId }, '-created_date', 3000).catch(() => []),
      svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 3000).catch(() => []),
      svc.entities.DailyCheckIn
        .filter({ client_id: clientId, check_in_date: { $gte: since } }, '-check_in_date', 12000)
        .catch(() => []),
      svc.entities.User.list(1000).catch(() => []),
    ]);

    const interventions = rowsOf(interventionsRaw);
    const assignments = rowsOf(assignmentsRaw).filter((a) => isLiveAssignment(a, today));
    const roster = rowsOf(rosterRaw).filter((r) => r && r.is_active !== false);
    const users = rowsOf(usersRaw).filter((u) => !u?.client_id || u.client_id === clientId);
    const checkIns = rowsOf(checkInsRaw).filter((r) => r?.check_in_date && r.check_in_date >= since);

    const checkInsByEmail = new Map<string, any[]>();
    checkIns.forEach((r: any) => {
      const email = lower(r?.user_email);
      if (!email) return;
      if (!checkInsByEmail.has(email)) checkInsByEmail.set(email, []);
      checkInsByEmail.get(email)!.push(r);
    });

    const assignmentsByAccount = new Map<string, string[]>();
    assignments.forEach((a: any) => {
      const email = lower(a?.employee_email);
      const accountId = String(a?.customer_account_id || '');
      if (!email || !accountId) return;
      if (!assignmentsByAccount.has(accountId)) assignmentsByAccount.set(accountId, []);
      assignmentsByAccount.get(accountId)!.push(email);
    });

    const teamByManager = new Map<string, string[]>();
    roster.forEach((r: any) => {
      const manager = lower(r?.manager_email);
      const email = lower(r?.email);
      if (!manager || !email) return;
      if (!teamByManager.has(manager)) teamByManager.set(manager, []);
      teamByManager.get(manager)!.push(email);
    });
    users.forEach((u: any) => {
      const manager = lower(u?.manager_email);
      const email = lower(u?.email);
      if (!manager || !email || manager === email) return;
      if (!teamByManager.has(manager)) teamByManager.set(manager, []);
      teamByManager.get(manager)!.push(email);
    });

    const allAssigned = [...new Set(assignments.map((a: any) => lower(a.employee_email)).filter(Boolean))];

    const emailsForScope = (row: any): string[] => {
      if (row?.scope === 'team') return [...new Set(teamByManager.get(lower(row?.manager_email)) || [])];
      if (row?.scope === 'org') return allAssigned;
      return [...new Set(assignmentsByAccount.get(String(row?.account_id || '')) || [])];
    };

    const participationIn = (emails: string[], from: string, to: string) => {
      const unique = [...new Set(emails.filter(Boolean))];
      if (!unique.length) return { people: 0, participating: 0, pct: null, high_load_pct: null };
      const participating = unique.filter((email) => {
        const rows = checkInsByEmail.get(email) || [];
        return rows.some((r) => {
          const date = String(r.check_in_date);
          return date >= from && date <= to;
        });
      });
      const loadRows = participating
        .flatMap((email) => checkInsByEmail.get(email) || [])
        .filter((r) => {
          const date = String(r.check_in_date);
          return date >= from && date <= to && typeof r.load_score === 'number';
        });
      return {
        people: unique.length,
        participating: participating.length,
        pct: pct(participating.length, unique.length),
        high_load_pct:
          participating.length >= MIN_GROUP_SIZE && loadRows.length
            ? pct(loadRows.filter((r) => r.load_score >= 4).length, loadRows.length)
            : null,
      };
    };

    const rows = interventions
      .map((row: any) => {
        const emails = emailsForScope(row);
        const start = row?.start_date ? String(row.start_date).slice(0, 10) : null;
        const end = row?.end_date ? String(row.end_date).slice(0, 10) : null;
        const effectiveEnd = end || today;

        const before = start ? participationIn(emails, shiftDay(start, -WINDOW_DAYS), shiftDay(start, -1)) : null;
        const after = start ? participationIn(emails, shiftDay(effectiveEnd, -(WINDOW_DAYS - 1)), effectiveEnd) : null;

        const metric = row?.metric_key === 'high_load' ? 'high_load' : 'participation';
        const beforeValue = metric === 'high_load' ? before?.high_load_pct ?? null : before?.pct ?? null;
        const afterValue = metric === 'high_load' ? after?.high_load_pct ?? null : after?.pct ?? null;
        const delta = beforeValue != null && afterValue != null ? afterValue - beforeValue : null;
        const expected =
          typeof row?.expected_effect_pct === 'number' ? row.expected_effect_pct : null;

        const measurable =
          row?.status !== 'planned' && row?.status !== 'abandoned' && delta != null && (after?.people || 0) > 0;
        const met = measurable && expected != null ? delta >= expected : null;

        return {
          id: row.id,
          title: row.title || 'Untitled intervention',
          scope: row.scope || 'account',
          account_id: row.account_id || null,
          account_name: row.account_name || null,
          manager_email: row.manager_email || null,
          intervention_type: row.intervention_type || 'other',
          status: row.status || 'active',
          owner_email: row.owner_email || null,
          hypothesis: row.hypothesis || null,
          metric_key: metric,
          expected_effect_pct: expected,
          start_date: start,
          end_date: end,
          running_days: start ? Math.max(0, Math.round((Date.now() - new Date(`${start}T00:00:00Z`).getTime()) / 86400000)) : null,
          people_in_scope: after?.people ?? before?.people ?? emails.length,
          before_pct: beforeValue,
          after_pct: afterValue,
          delta_pp: delta == null ? null : Math.round(delta * 10) / 10,
          measured: measurable,
          met,
          not_measured_reason: measurable
            ? null
            : row?.status === 'planned'
              ? 'Not started yet.'
              : row?.status === 'abandoned'
                ? 'Stopped, so no effect is claimed.'
                : after?.people === 0
                  ? 'Nobody is assigned to this scope any more.'
                  : 'Not enough check-ins on both sides of the window to measure a change.',
        };
      })
      .sort((a, b) => String(b.start_date || '').localeCompare(String(a.start_date || '')));

    const measured = rows.filter((r) => r.measured);
    const improved = measured.filter((r) => (r.delta_pp || 0) > 0);

    return Response.json({
      client_id: clientId,
      window_days: WINDOW_DAYS,
      min_group_size: MIN_GROUP_SIZE,
      interventions: rows,
      summary: {
        total: rows.length,
        active: rows.filter((r) => r.status === 'active' || r.status === 'planned').length,
        measured: measured.length,
        improved: improved.length,
        avg_delta_pp: measured.length
          ? Math.round((measured.reduce((sum, r) => sum + (r.delta_pp || 0), 0) / measured.length) * 10) / 10
          : null,
        met_expectation: measured.filter((r) => r.met === true).length,
      },
      sources: {
        interventions: interventions.length,
        accounts: rowsOf(accountsRaw).length,
        check_ins_180d: checkIns.length,
        people_assigned: allAssigned.length,
      },
    });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Could not load the intervention ledger' },
      { status: 500 },
    );
  }
}
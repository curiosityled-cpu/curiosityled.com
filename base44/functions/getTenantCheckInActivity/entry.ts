/**
 * getTenantCheckInActivity — how much check-in activity a tenant actually has.
 *
 * The Leadership Intelligence Hub reads assessments and manager behaviour
 * trends. A tenant whose people only check in (frontline and small teams) has
 * neither, so its Hub read as empty even though the check-ins were being saved.
 * This returns the participation picture for the resolved tenant: how many
 * check-ins were completed, by how many people, and when.
 *
 * Participation counts carry no answer content, so they are always returned.
 * Measure averages are answer content and stay behind the same minimum group
 * size (n>=5) the rest of the organisation reporting uses.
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
const WINDOW_DAYS = 28;
const SPARKLINE_DAYS = 14;

const MEASURES = [
  { key: 'energy', label: 'Energy', field: 'energy_score' },
  { key: 'confidence', label: 'Confidence', field: 'confidence_score' },
  { key: 'focus', label: 'Focus', field: 'focus_score' },
  { key: 'load', label: 'Load', field: 'load_score' },
  { key: 'growth', label: 'Growth', field: 'growth_score' },
];

function dayKey(offsetDays) {
  return new Date(Date.now() - offsetDays * 86400000).toISOString().slice(0, 10);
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
    const since = dayKey(WINDOW_DAYS);
    const raw = await svc.entities.DailyCheckIn.filter({ client_id: clientId }, '-check_in_date', 1000);
    const rows = (Array.isArray(raw) ? raw : raw?.items || []).filter(
      (r: any) => r?.check_in_date && r.check_in_date >= since,
    );

    const people = new Set<string>();
    const perDay = new Map<string, number>();
    let morning = 0;
    let evening = 0;

    for (const row of rows) {
      const email = String(row.user_email || '').toLowerCase();
      if (email) people.add(email);
      perDay.set(row.check_in_date, (perDay.get(row.check_in_date) || 0) + 1);
      if (row.check_in_type === 'evening') evening++;
      else morning++;
    }

    const byDay = [];
    for (let i = SPARKLINE_DAYS - 1; i >= 0; i--) {
      const date = dayKey(i);
      byDay.push({ date, count: perDay.get(date) || 0 });
    }

    const lastActivity = [...perDay.keys()].sort().pop() || null;
    const contentUnlocked = people.size >= MIN_GROUP_SIZE;

    let measures: any = null;
    if (contentUnlocked) {
      measures = MEASURES.map((m) => {
        const values = rows.map((r: any) => r[m.field]).filter((v: any) => typeof v === 'number');
        if (!values.length) return null;
        const average = Math.round((values.reduce((a: number, b: number) => a + b, 0) / values.length) * 10) / 10;
        return { key: m.key, label: m.label, average, responses: values.length };
      }).filter(Boolean);
    }

    return Response.json({
      client_id: clientId,
      window_days: WINDOW_DAYS,
      total_check_ins: rows.length,
      participants: people.size,
      morning_count: morning,
      evening_count: evening,
      last_activity: lastActivity,
      by_day: byDay,
      content_unlocked: contentUnlocked,
      minimum_group: MIN_GROUP_SIZE,
      measures,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
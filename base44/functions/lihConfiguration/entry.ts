/**
 * lihConfiguration — the Leadership Intelligence Hub's per-client setup.
 *
 * Reads, and on request writes, the settings that decide how the Hub describes
 * what it measures: the benchmark the organisation holds itself to, how much
 * evidence a strategic briefing needs, and the smallest group a wellbeing
 * aggregate may describe. It also returns what the Hub already reuses from
 * existing records, so an administrator can see that workforce economics and
 * account terms are configured elsewhere rather than re-entered here.
 *
 * The tenant is resolved on the server and never taken from the request. A
 * tenant administrator may only affect their own organisation; a Platform
 * Admin may affect any. Reads are open to the reporting roles that can already
 * see the Hub, because a viewer must read the same thresholds as an editor.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolveActiveClient, tenantBlockedResponse, canActOnClient, readAppRole } from '../../shared/tenantContext.ts';
import { resolveLihConfiguration, PRIVACY_FLOOR } from '../../shared/lihConfiguration.ts';

const READ_ROLES = [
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

const EDIT_ROLES = ['Super Administrator', 'Platform Admin'];

const rowsOf = (value: any): any[] => (Array.isArray(value) ? value : value?.items || []);

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const role = readAppRole(user);
    if (!READ_ROLES.includes(role)) {
      return Response.json({ error: 'Forbidden: organisation reporting access required' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action === 'save' ? 'save' : 'read';
    const canEdit = EDIT_ROLES.includes(role);
    if (action === 'save' && !canEdit) {
      return Response.json(
        { error: 'Forbidden: only an organisation or platform administrator can change Hub setup' },
        { status: 403 },
      );
    }

    const tenant = await resolveActiveClient(base44, user, body.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);

    const clientId = tenant.client_id || '';
    if (!clientId) return Response.json({ error: 'No organisation selected' }, { status: 403 });
    if (!canActOnClient(tenant, clientId)) {
      return Response.json({ error: 'Forbidden for this organisation' }, { status: 403 });
    }

    const svc = base44.asServiceRole;
    const [configRaw, assumptionRaw, accountsRaw, clientRaw] = await Promise.all([
      svc.entities.LihConfiguration.filter({ client_id: clientId }, '-updated_at', 5).catch(() => []),
      svc.entities.WorkforceAssumption.filter({ client_id: clientId }, '-updated_at', 5).catch(() => []),
      svc.entities.CustomerAccount.filter({ client_id: clientId }, '-created_date', 200).catch(() => []),
      svc.entities.Client.filter({ id: clientId }).catch(() => []),
    ]);

    const configRow = rowsOf(configRaw)[0] || null;
    const current = resolveLihConfiguration(configRow);
    let saved = current;

    if (action === 'save') {
      const input = body.values && typeof body.values === 'object' ? body.values : {};
      const int = (value: any, fallback: number, min: number, max: number) => {
        const parsed = Number(value);
        if (String(value ?? '').trim() === '' || !Number.isFinite(parsed)) return fallback;
        return Math.min(max, Math.max(min, Math.round(parsed)));
      };

      const benchmark = int(input.me_benchmark_pct, current.me_benchmark_pct, 50, 100);
      const payload = {
        client_id: clientId,
        me_benchmark_pct: benchmark,
        me_watch_pct: int(input.me_watch_pct, current.me_watch_pct, 20, benchmark - 1),
        min_assessments_for_briefing: int(
          input.min_assessments_for_briefing,
          current.min_assessments_for_briefing,
          1,
          50,
        ),
        minimum_group_size: int(input.minimum_group_size, current.minimum_group_size, PRIVACY_FLOOR, 50),
        context_note:
          typeof input.context_note === 'string' ? input.context_note.slice(0, 1000) : current.context_note,
        updated_by_email: user.email,
        updated_at: new Date().toISOString(),
      };

      if (configRow?.id) await svc.entities.LihConfiguration.update(configRow.id, payload);
      else await svc.entities.LihConfiguration.create(payload);

      saved = resolveLihConfiguration(payload);
    }

    const accounts = rowsOf(accountsRaw);
    const assumption = rowsOf(assumptionRaw)[0] || null;
    const clientRow = rowsOf(clientRaw)[0] || null;

    return Response.json({
      client_id: clientId,
      client_name: tenant.client?.name || clientRow?.name || null,
      synthetic:
        tenant.client?.settings?.succession_demo === true || clientRow?.settings?.succession_demo === true,
      can_edit: canEdit,
      config: saved,
      review: {
        workforce: assumption
          ? {
              currency: assumption.currency || 'USD',
              replacement_cost: assumption.replacement_cost ?? null,
              baseline_annual_attrition_pct: assumption.baseline_annual_attrition_pct ?? null,
              contract_attrition_threshold_pct: assumption.contract_attrition_threshold_pct ?? null,
              updated_at: assumption.updated_at || null,
            }
          : null,
        accounts: {
          total: accounts.length,
          with_attrition_ceiling: accounts.filter(
            (a: any) => typeof a?.contract_attrition_threshold_pct === 'number',
          ).length,
          with_leavers_recorded: accounts.filter((a: any) => typeof a?.voluntary_leavers_12m === 'number')
            .length,
        },
        organisation: {
          industry: clientRow?.industry || null,
          business_timezone: tenant.client?.business_timezone || clientRow?.business_timezone || null,
        },
      },
    });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'Could not read Hub setup' }, { status: 500 });
  }
}
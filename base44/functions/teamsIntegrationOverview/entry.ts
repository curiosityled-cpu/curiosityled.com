/**
 * teamsIntegrationOverview — the read model behind the Atreus-in-Teams console.
 *
 * One call returns everything an administrator reviews: who is linked, what the
 * tenant allows, the full action catalogue marked with what is live, sync health,
 * open conflicts and recent audit. Nothing here writes.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { catalogueForTenant } from '../../shared/atreusActions.ts';

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Platform Admin only. This console configures a client's Microsoft tenant,
    // which is our responsibility to run — not something a client administrator
    // sets up for themselves.
    if (roleOf(user) !== 'Platform Admin') {
      return Response.json(
        { error: 'FORBIDDEN', message: 'Only the Platform Administrator can review the Teams integration.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const ctx = await resolveActiveClient(base44, user, body?.client_id || null);
    if (!ctx.client_id) {
      return Response.json({ error: ctx.blocked_reason || 'TENANT_NOT_ASSIGNED' }, { status: 403 });
    }

    const clientId = ctx.client_id;
    const service = base44.asServiceRole;

    const [configs, links, conflicts, audit, records] = await Promise.all([
      service.entities.TeamsTenantConfig.filter({ client_id: clientId }).catch(() => []),
      service.entities.TeamsIdentityLink.filter({ client_id: clientId }, '-last_seen_at', 200).catch(() => []),
      service.entities.IntegrationSyncConflict.filter({ client_id: clientId, status: 'open' }, '-created_date', 50).catch(() => []),
      service.entities.AtreusActionAudit.filter({ client_id: clientId }, '-created_date', 40).catch(() => []),
      service.entities.IntegrationSyncRecord.filter({ client_id: clientId }, '-created_date', 300).catch(() => []),
    ]);

    const config = rows(configs)[0] || null;
    const linkRows = rows(links);
    const recordRows = rows(records);

    const since = Date.now() - 24 * 60 * 60 * 1000;
    const recent = recordRows.filter((r: any) => new Date(r.created_date || r.occurred_at).getTime() >= since);

    const systems = (config?.sync_systems || []).map((entry: any) => {
      const mine = recent.filter(
        (r: any) => r.system === entry.system && r.category === entry.category
      );
      const failed = mine.filter((r: any) => r.status === 'failed' || r.status === 'conflict').length;
      return {
        system: entry.system,
        category: entry.category,
        ownership: entry.ownership,
        direction: entry.direction || 'inbound',
        enabled: entry.enabled !== false,
        last_event_at: mine[0]?.created_date || null,
        applied_24h: mine.filter((r: any) => r.status === 'applied').length,
        failed_24h: failed,
        status: failed > 0 ? 'attention' : 'healthy',
      };
    });

    const actions = catalogueForTenant(config?.enabled_action_keys || []);

    return Response.json({
      client: { id: ctx.client_id, name: ctx.client?.name || null },
      configured: !!config,
      config: config
        ? {
            id: config.id,
            microsoft_tenant_id: config.microsoft_tenant_id,
            tenant_display_name: config.tenant_display_name || null,
            status: config.status,
            identity_mode: config.identity_mode,
            require_tenant_match: config.require_tenant_match !== false,
            allowed_domains: config.allowed_domains || [],
            context_sources: config.context_sources || {},
            rollout_stage: config.rollout_stage || 1,
            sync_enabled: !!config.sync_enabled,
            sync_direction: config.sync_direction || 'inbound',
            // The delivery credential never leaves the server: the console only
            // needs to know whether one is stored for each system.
            sync_systems: (config.sync_systems || []).map((s: any) => ({
              system: s.system,
              category: s.category,
              ownership: s.ownership,
              direction: s.direction || 'inbound',
              outbound_url: s.outbound_url || '',
              enabled: s.enabled !== false,
              has_outbound_token: !!s.outbound_token,
            })),
            sync_token_issued_at: config.sync_token_issued_at || null,
            last_sync_at: config.last_sync_at || null,
            notes: config.notes || null,
          }
        : null,
      stats: {
        linked: linkRows.filter((l: any) => l.status === 'active').length,
        review: linkRows.filter((l: any) => l.status !== 'active' && l.status !== 'revoked').length,
        actions: actions.filter((a: any) => a.enabled).length,
        conflicts: rows(conflicts).length,
      },
      links: linkRows,
      actions,
      systems,
      conflicts: rows(conflicts),
      audit: rows(audit),
      canConfigure: ['Admin Level 2', 'Super Administrator', 'Platform Admin'].includes(roleOf(user)),
    });
  } catch (error: any) {
    console.error('teamsIntegrationOverview error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
});
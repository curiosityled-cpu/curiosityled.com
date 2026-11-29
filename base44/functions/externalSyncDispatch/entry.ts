/**
 * externalSyncDispatch — the outbound half.
 *
 * Called when Curiosity Led owns a category and something changed that an
 * outside system is meant to receive. The intent is recorded first, then the
 * delivery is attempted, so a failure is a queued row rather than a lost change.
 *
 * Two callers are allowed:
 *   - a backend function, with the internal secret (a completion the app made)
 *   - an organisation administrator, for a manual re-send
 *
 * POST /functions/externalSyncDispatch
 *   { internal_secret?, system, category, entity_type, local_id, person_email,
 *     payload, idempotency_key }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { ORG_ADMIN_ROLES } from '../../shared/atreusActions.ts';
import { deliverOutbound } from '../../shared/externalSync.ts';

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const internalSecret = Deno.env.get('INTERNAL_FUNCTION_SECRET');
    const isInternal = !!internalSecret && body?.internal_secret === internalSecret;

    const base44 = createClientFromRequest(req);
    const service = base44.asServiceRole;

    let config: any = null;

    if (isInternal) {
      if (!body?.client_id) return Response.json({ error: 'CLIENT_REQUIRED' }, { status: 400 });
      config = rows(
        await service.entities.TeamsTenantConfig.filter({ client_id: body.client_id }).catch(() => [])
      )[0];
    } else {
      const user = await base44.auth.me();
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      if (!ORG_ADMIN_ROLES.includes(roleOf(user))) {
        return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
      }
      const ctx = await resolveActiveClient(base44, user, body?.client_id || null);
      if (!ctx.client_id) {
        return Response.json({ error: ctx.blocked_reason || 'TENANT_NOT_ASSIGNED' }, { status: 403 });
      }
      config = rows(
        await service.entities.TeamsTenantConfig.filter({ client_id: ctx.client_id }).catch(() => [])
      )[0];
    }

    if (!config) return Response.json({ error: 'NOT_CONFIGURED' }, { status: 400 });
    if (!config.sync_enabled) return Response.json({ error: 'SYNC_DISABLED' }, { status: 403 });
    if (config.sync_direction === 'inbound') {
      return Response.json({ error: 'OUTBOUND_NOT_ENABLED' }, { status: 403 });
    }

    const system = String(body?.system || '').trim();
    const category = String(body?.category || '').trim();
    if (!system || !category) {
      return Response.json({ error: 'SYSTEM_AND_CATEGORY_REQUIRED' }, { status: 400 });
    }

    const result = await deliverOutbound(service, {
      config,
      system,
      category,
      entityType: body?.entity_type || 'Unknown',
      localId: body?.local_id || '',
      personEmail: body?.person_email || '',
      payload: body?.payload || {},
      idempotencyKey: String(
        body?.idempotency_key || `${system}:${category}:${body?.local_id || ''}:${Date.now()}`
      ),
    });

    return Response.json({
      success: result.delivered,
      reason: result.reason,
    });
  } catch (error: any) {
    console.error('externalSyncDispatch error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
});
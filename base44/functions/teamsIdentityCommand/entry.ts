/**
 * teamsIdentityCommand — the administrator's side of the identity model.
 *
 * Everything here is a deliberate act by a person who can already administer the
 * tenant: approve a link, map one by hand, revoke it, change the tenant's rules,
 * switch an action on, rotate the sync token, or settle a sync conflict.
 *
 * The server never trusts the caller's client: the tenant comes from the
 * resolver, and every record is re-checked against it before it is touched.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { resolveActiveClient, membershipClientId } from '../../shared/tenantContext.ts';
import {
  defaultsForStage,
  getAction,
} from '../../shared/atreusActions.ts';
import { sha256Hex } from '../../shared/externalSync.ts';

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

    const role = roleOf(user);
    const isPlatformAdmin = role === 'Platform Admin';

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    // A caller-supplied tenant is honoured only for the Platform Administrator.
    // A granted manager is always pinned to their own membership.
    const ctx = await resolveActiveClient(base44, user, isPlatformAdmin ? body?.client_id || null : null);
    if (!ctx.client_id) {
      return Response.json({ error: ctx.blocked_reason || 'TENANT_NOT_ASSIGNED' }, { status: 403 });
    }
    const clientId = ctx.client_id;
    const service = base44.asServiceRole;

    const config =
      rows(await service.entities.TeamsTenantConfig.filter({ client_id: clientId }).catch(() => []))[0] || null;

    // Who may manage this connection: the Platform Administrator, or a person the
    // tenant named on its own record. The grant lives on the tenant, never on the
    // person, so it cannot be written from their own session.
    const managerEmails = (config?.integration_manager_emails || []).map((e: any) =>
      String(e).toLowerCase()
    );
    const canManage = isPlatformAdmin || managerEmails.includes(String(user.email || '').toLowerCase());
    if (!canManage) {
      return Response.json(
        {
          error: 'FORBIDDEN',
          message:
            'Only the Platform Administrator or a named manager of this organisation can change this connection.',
        },
        { status: 403 }
      );
    }

    // ── Identity links ───────────────────────────────────────────────────────
    if (action === 'approve' || action === 'map' || action === 'revoke' || action === 'deny') {
      const links = rows(
        await service.entities.TeamsIdentityLink.filter({ id: body?.link_id }).catch(() => [])
      );
      const link = links[0];
      if (!link || link.client_id !== clientId) {
        return Response.json({ error: 'LINK_NOT_FOUND' }, { status: 404 });
      }

      if (action === 'revoke') {
        await service.entities.TeamsIdentityLink.update(link.id, {
          status: 'revoked',
          status_reason: 'REVOKED_BY_ADMIN',
          revoked_at: new Date().toISOString(),
          revoked_by_email: user.email,
          notes: body?.notes || link.notes || null,
        });
        return Response.json({ success: true, status: 'revoked' });
      }

      if (action === 'deny') {
        await service.entities.TeamsIdentityLink.update(link.id, {
          status: 'denied',
          status_reason: 'ADMIN_DENIED',
          revoked_at: new Date().toISOString(),
          revoked_by_email: user.email,
          notes: body?.notes || link.notes || null,
        });
        return Response.json({ success: true, status: 'denied' });
      }

      // approve / map both need a target person.
      const targetEmail = String(body?.app_user_email || link.app_user_email || '')
        .trim()
        .toLowerCase();
      if (!targetEmail) {
        return Response.json(
          { error: 'TARGET_REQUIRED', message: 'Choose the Curiosity Led person this Teams account belongs to.' },
          { status: 400 }
        );
      }

      const targetRows = rows(
        await service.entities.User.filter({ email: targetEmail }).catch(() => [])
      );
      const target = targetRows[0];
      if (!target) {
        return Response.json({ error: 'TARGET_NOT_FOUND' }, { status: 404 });
      }
      if (membershipClientId(target) !== clientId) {
        return Response.json(
          { error: 'TARGET_OUTSIDE_TENANT', message: 'That person belongs to a different organisation.' },
          { status: 400 }
        );
      }

      const updated = await service.entities.TeamsIdentityLink.update(link.id, {
        status: 'active',
        app_user_email: target.email,
        app_user_id: target.id,
        link_method: 'admin_mapping',
        verified_email_match: false,
        status_reason: action === 'map' ? 'ADMIN_MAPPED' : 'ADMIN_APPROVED',
        linked_at: new Date().toISOString(),
        linked_by_email: user.email,
        revoked_at: null,
        revoked_by_email: null,
        notes: body?.notes || link.notes || null,
      });

      return Response.json({ success: true, link: updated });
    }

    // ── Everything below changes the tenant's rules ──────────────────────────

    if (action === 'upsert_config') {
      const tenantId = String(body?.microsoft_tenant_id || config?.microsoft_tenant_id || '').trim();
      if (!tenantId) {
        return Response.json({ error: 'TENANT_ID_REQUIRED' }, { status: 400 });
      }

      const stage = Number(body?.rollout_stage ?? config?.rollout_stage ?? 1);

      // A stored delivery credential is never echoed back to the browser, so an
      // incoming row that leaves it blank means "keep the one you have" rather
      // than "delete it". Without this, saving any other field wipes it.
      const priorSystems = new Map(
        (config?.sync_systems || []).map((s: any) => [`${s.system}|${s.category}`, s])
      );
      const incomingSystems = body?.sync_systems ?? config?.sync_systems ?? [];
      const syncSystems = Array.isArray(incomingSystems)
        ? incomingSystems.map((entry: any) => {
            const rest = { ...(entry || {}) };
            delete rest.has_outbound_token;
            const prior = priorSystems.get(`${rest.system}|${rest.category}`);
            const supplied =
              typeof rest.outbound_token === 'string' ? rest.outbound_token.trim() : '';
            return { ...rest, outbound_token: supplied || prior?.outbound_token || null };
          })
        : [];

      const patch: Record<string, any> = {
        client_id: clientId,
        microsoft_tenant_id: tenantId,
        tenant_display_name: body?.tenant_display_name ?? config?.tenant_display_name ?? null,
        status: body?.status ?? config?.status ?? 'pending_approval',
        identity_mode: body?.identity_mode ?? config?.identity_mode ?? 'hybrid',
        require_tenant_match: body?.require_tenant_match ?? config?.require_tenant_match ?? true,
        allowed_domains: body?.allowed_domains ?? config?.allowed_domains ?? [],
        context_sources: body?.context_sources ?? config?.context_sources ?? {},
        rollout_stage: stage,
        sync_enabled: body?.sync_enabled ?? config?.sync_enabled ?? false,
        sync_direction: body?.sync_direction ?? config?.sync_direction ?? 'inbound',
        sync_systems: syncSystems,
        notes: body?.notes ?? config?.notes ?? null,
        configured_by_email: user.email,
      };

      // The list of named managers is itself a grant, so only the Platform
      // Administrator may change it — otherwise a manager could add an accomplice.
      patch.integration_manager_emails =
        isPlatformAdmin && Array.isArray(body?.integration_manager_emails)
          ? body.integration_manager_emails
              .map((e: any) => String(e).trim().toLowerCase())
              .filter(Boolean)
          : config?.integration_manager_emails || [];

      // Reaching a stage switches on that stage's default actions. An existing
      // enabled list is never silently replaced.
      if (!config?.enabled_action_keys?.length) {
        patch.enabled_action_keys = defaultsForStage(stage);
      }

      const saved = config
        ? await service.entities.TeamsTenantConfig.update(config.id, patch)
        : await service.entities.TeamsTenantConfig.create(patch);

      return Response.json({ success: true, config: saved });
    }

    if (!config) {
      return Response.json(
        { error: 'NOT_CONFIGURED', message: 'Connect the Microsoft tenant first.' },
        { status: 400 }
      );
    }

    if (action === 'set_action') {
      const key = String(body?.key || '');
      const definition = getAction(key);
      if (!definition) return Response.json({ error: 'UNKNOWN_ACTION' }, { status: 404 });

      const enabled = new Set(config.enabled_action_keys || []);
      if (body?.enabled) {
        if (!definition.handler) {
          return Response.json(
            {
              error: 'NOT_AVAILABLE_IN_TEAMS',
              message: 'That action runs inside the Curiosity Led app. It has no Teams handler yet.',
            },
            { status: 400 }
          );
        }
        if (definition.phase > (config.rollout_stage || 1)) {
          return Response.json(
            {
              error: 'STAGE_LOCKED',
              message: `That action belongs to stage ${definition.phase}. Move the rollout to that stage first.`,
            },
            { status: 400 }
          );
        }
        enabled.add(key);
      } else {
        enabled.delete(key);
      }

      const updated = await service.entities.TeamsTenantConfig.update(config.id, {
        enabled_action_keys: [...enabled],
      });
      return Response.json({ success: true, enabled_action_keys: updated?.enabled_action_keys || [...enabled] });
    }

    if (action === 'rotate_token') {
      const token = `cls_${crypto.randomUUID().replace(/-/g, '')}`;
      const hash = await sha256Hex(token);
      await service.entities.TeamsTenantConfig.update(config.id, {
        sync_token_hash: hash,
        sync_token_issued_at: new Date().toISOString(),
      });
      // Shown once, never stored in clear.
      return Response.json({ success: true, token });
    }

    if (action === 'resolve_conflict') {
      const conflicts = rows(
        await service.entities.IntegrationSyncConflict.filter({ id: body?.conflict_id }).catch(() => [])
      );
      const conflict = conflicts[0];
      if (!conflict || conflict.client_id !== clientId) {
        return Response.json({ error: 'CONFLICT_NOT_FOUND' }, { status: 404 });
      }

      const keepExternal = body?.resolution === 'keep_external';

      if (keepExternal && conflict.local_id && conflict.entity_type === 'ExternalLearningRecord') {
        const patch: Record<string, any> = {};
        if (conflict.field === 'completed_at') patch.completed_at = conflict.external_value;
        if (conflict.field === 'score') patch.score = Number(conflict.external_value);
        if (conflict.field === 'passed') patch.passed = conflict.external_value === 'true';
        if (Object.keys(patch).length) {
          await service.entities.ExternalLearningRecord.update(conflict.local_id, patch).catch(() => {});
        }
      }

      await service.entities.IntegrationSyncConflict.update(conflict.id, {
        status: keepExternal ? 'resolved_external' : 'resolved_local',
        resolved_by_email: user.email,
        resolved_at: new Date().toISOString(),
        notes: body?.notes || null,
      });

      return Response.json({ success: true });
    }

    return Response.json({ error: 'UNKNOWN_COMMAND' }, { status: 400 });
  } catch (error: any) {
    console.error('teamsIdentityCommand error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
});
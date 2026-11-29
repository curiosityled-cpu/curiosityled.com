/**
 * externalSyncIngest — the inbound half of governed synchronisation.
 *
 * An outside system (an LMS, an HRIS) posts here with the per-tenant sync token.
 * The tenant is resolved FROM THE TOKEN, never from the body, so one tenant can
 * never write into another's records by naming it.
 *
 * Each event is recorded before it is applied, keyed by idempotency, so a
 * replayed delivery is recognised instead of applied twice.
 *
 * POST /functions/externalSyncIngest
 *   header  x-sync-token: cls_...
 *   body    { system, event_type, idempotency_key?, records: [...] }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { membershipClientId } from '../../shared/tenantContext.ts';
import {
  sha256Hex,
  beginSyncRecord,
  markSync,
  applyInboundLearning,
} from '../../shared/externalSync.ts';

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

const SUPPORTED = new Set(['learning.completed', 'learning.updated']);

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const token = req.headers.get('x-sync-token') || '';
    if (!token) return Response.json({ error: 'SYNC_TOKEN_MISSING' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const system = String(body?.system || '').trim();
    const eventType = String(body?.event_type || '').trim();
    const records = Array.isArray(body?.records) ? body.records : [];

    if (!system) return Response.json({ error: 'SYSTEM_REQUIRED' }, { status: 400 });
    if (!SUPPORTED.has(eventType)) {
      return Response.json({ error: 'UNSUPPORTED_EVENT', event_type: eventType }, { status: 400 });
    }
    if (!records.length) return Response.json({ error: 'NO_RECORDS' }, { status: 400 });

    const service = createClientFromRequest(req).asServiceRole;

    // ── Resolve the tenant from the token ────────────────────────────────────
    const hash = await sha256Hex(token);
    const configs = rows(
      await service.entities.TeamsTenantConfig.filter({ sync_token_hash: hash }).catch(() => [])
    );
    const config = configs[0];
    if (!config) return Response.json({ error: 'SYNC_TOKEN_INVALID' }, { status: 401 });
    if (!config.sync_enabled) {
      return Response.json({ error: 'SYNC_DISABLED' }, { status: 403 });
    }
    if (config.sync_direction === 'outbound') {
      return Response.json({ error: 'INBOUND_NOT_ENABLED' }, { status: 403 });
    }

    const configuredSystem = (config.sync_systems || []).some((s: any) => s.system === system);
    if (!configuredSystem) {
      return Response.json({ error: 'SYSTEM_NOT_CONFIGURED', system }, { status: 400 });
    }

    const results: any[] = [];

    for (const record of records) {
      const externalId = String(record?.external_id || '').trim();
      const personEmail = String(record?.person_email || '').trim().toLowerCase();

      if (!externalId || !personEmail) {
        results.push({ external_id: externalId || null, status: 'failed', error: 'EXTERNAL_ID_OR_PERSON_MISSING' });
        continue;
      }

      // The person must exist in this tenant. An unknown address is a failed
      // match for an administrator to resolve, never a new account.
      const people = rows(
        await service.entities.User.filter({ email: personEmail }).catch(() => [])
      );
      const person = people.find((p) => membershipClientId(p) === config.client_id);
      if (!person) {
        const key = String(body?.idempotency_key || `${eventType}:${externalId}`);
        const { record: syncRecord } = await beginSyncRecord(service, {
          clientId: config.client_id,
          system,
          direction: 'inbound',
          category: 'Learning completion',
          entityType: 'ExternalLearningRecord',
          externalId,
          personEmail,
          idempotencyKey: key,
          payload: record,
          source: 'webhook',
          occurredAt: record?.completed_at || null,
        });
        await markSync(service, syncRecord.id, {
          status: 'failed',
          error: 'PERSON_NOT_IN_TENANT',
        });
        results.push({ external_id: externalId, status: 'failed', error: 'PERSON_NOT_IN_TENANT' });
        continue;
      }

      const idempotencyKey = String(
        body?.idempotency_key || `${eventType}:${externalId}:${record?.completed_at || ''}`
      );

      const { record: syncRecord, duplicate } = await beginSyncRecord(service, {
        clientId: config.client_id,
        system,
        direction: 'inbound',
        category: 'Learning completion',
        entityType: 'ExternalLearningRecord',
        externalId,
        personEmail,
        idempotencyKey,
        payload: record,
        source: 'webhook',
        occurredAt: record?.completed_at || null,
      });

      if (duplicate) {
        results.push({ external_id: externalId, status: 'skipped', reason: 'DUPLICATE' });
        continue;
      }

      try {
        const applied = await applyInboundLearning(service, config, system, {
          external_id: externalId,
          person_email: personEmail,
          learner_name: record?.learner_name || person.full_name || null,
          course_title: record?.course_title || 'Untitled course',
          completed_at: record?.completed_at || null,
          score: record?.score ?? null,
          passed: record?.passed ?? null,
          duration_minutes: record?.duration_minutes ?? null,
          external_url: record?.external_url || null,
        });

        await markSync(service, syncRecord.id, {
          status: applied.outcome === 'conflict' ? 'conflict' : applied.outcome === 'unchanged' ? 'skipped' : 'applied',
          local_id: applied.recordId,
          applied_at: new Date().toISOString(),
        });

        if (applied.outcome !== 'conflict') {
          await service.entities.TeamsTenantConfig
            .update(config.id, { last_sync_at: new Date().toISOString() })
            .catch(() => {});
        }

        results.push({ external_id: externalId, status: applied.outcome });
      } catch (error: any) {
        await markSync(service, syncRecord.id, {
          status: 'failed',
          error: String(error?.message || error).slice(0, 400),
        });
        results.push({ external_id: externalId, status: 'failed', error: 'APPLY_FAILED' });
      }
    }

    const failed = results.filter((r) => r.status === 'failed').length;
    return Response.json({
      success: failed === 0,
      received: records.length,
      applied: results.filter((r) => r.status === 'created' || r.status === 'updated').length,
      conflicts: results.filter((r) => r.status === 'conflict').length,
      failed,
      results,
    });
  } catch (error: any) {
    console.error('externalSyncIngest error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
});
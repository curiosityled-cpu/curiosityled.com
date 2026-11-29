/**
 * Governed synchronisation with outside systems.
 *
 * Three rules keep this honest:
 *
 *   1. Every event leaves a row in IntegrationSyncRecord, keyed by idempotency.
 *      A replayed webhook is recognised and skipped rather than applied twice.
 *   2. Each category has exactly one owner, declared in the tenant config. If
 *      the outside system owns it, its value is written; if Curiosity Led owns
 *      it, the disagreement becomes a conflict for a person to settle.
 *   3. Nothing is overwritten while a conflict is open.
 *
 * Outbound delivery is deliberately small: it records the intent first, then
 * attempts the call, so a failed delivery is a visible queued row rather than a
 * lost change.
 */

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Stable JSON so the same payload always hashes the same way. */
export function canonicalJson(value: any): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
}

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

export interface SyncStartInput {
  clientId: string;
  system: string;
  direction: "inbound" | "outbound";
  category: string;
  entityType: string;
  localId?: string | null;
  externalId?: string | null;
  personEmail?: string | null;
  idempotencyKey: string;
  payload: any;
  source: "webhook" | "poll" | "manual" | "action";
  occurredAt?: string | null;
}

export async function beginSyncRecord(serviceBase44: any, input: SyncStartInput) {
  const payloadHash = await sha256Hex(canonicalJson(input.payload || {}));

  const existing = rows(
    await serviceBase44.entities.IntegrationSyncRecord
      .filter({
        client_id: input.clientId,
        system: input.system,
        idempotency_key: input.idempotencyKey,
      })
      .catch(() => [])
  )[0];

  if (existing) {
    return { record: existing, duplicate: true, payloadHash };
  }

  const record = await serviceBase44.entities.IntegrationSyncRecord.create({
    client_id: input.clientId,
    system: input.system,
    direction: input.direction,
    category: input.category,
    entity_type: input.entityType,
    local_id: input.localId || null,
    external_id: input.externalId || null,
    person_email: input.personEmail || null,
    idempotency_key: input.idempotencyKey,
    payload_hash: payloadHash,
    status: "pending",
    source: input.source,
    occurred_at: input.occurredAt || new Date().toISOString(),
    attempts: 1,
  });

  return { record, duplicate: false, payloadHash };
}

export async function markSync(
  serviceBase44: any,
  recordId: string,
  patch: Record<string, any>
) {
  await serviceBase44.entities.IntegrationSyncRecord.update(recordId, patch).catch(() => {});
}

export async function raiseConflict(
  serviceBase44: any,
  input: {
    clientId: string;
    system: string;
    category: string;
    entityType: string;
    localId?: string | null;
    externalId?: string | null;
    personEmail?: string | null;
    field: string;
    localValue: string;
    externalValue: string;
    ownership: "local" | "external";
  }
) {
  const open = rows(
    await serviceBase44.entities.IntegrationSyncConflict
      .filter({
        client_id: input.clientId,
        system: input.system,
        local_id: input.localId || null,
        field: input.field,
        status: "open",
      })
      .catch(() => [])
  )[0];

  if (open) return open;

  return await serviceBase44.entities.IntegrationSyncConflict.create({
    client_id: input.clientId,
    system: input.system,
    category: input.category,
    entity_type: input.entityType,
    local_id: input.localId || null,
    external_id: input.externalId || null,
    person_email: input.personEmail || null,
    field: input.field,
    local_value: input.localValue,
    external_value: input.externalValue,
    ownership: input.ownership,
    status: "open",
  });
}

/** The ownership rule for a category, from the tenant config. */
export function ownershipFor(config: any, system: string, category: string): "local" | "external" {
  const entry = (config?.sync_systems || []).find(
    (s: any) => s.system === system && s.category === category
  );
  return entry?.ownership === "local" ? "local" : "external";
}

export interface InboundLearning {
  external_id: string;
  person_email: string;
  learner_name?: string;
  course_title: string;
  completed_at?: string | null;
  score?: number | null;
  passed?: boolean | null;
  duration_minutes?: number | null;
  external_url?: string | null;
}

/**
 * Apply one learning-completion event from an outside system.
 *
 * The record lives in ExternalLearningRecord, which is the app's existing home
 * for learning completed elsewhere — not a second copy of it.
 */
export async function applyInboundLearning(
  serviceBase44: any,
  config: any,
  system: string,
  event: InboundLearning
) {
  const category = "Learning completion";
  const ownership = ownershipFor(config, system, category);

  const existing = rows(
    await serviceBase44.entities.ExternalLearningRecord
      .filter({
        client_id: config.client_id,
        source_system: system,
        external_id: event.external_id,
      })
      .catch(() => [])
  )[0];

  const incoming = {
    client_id: config.client_id,
    user_email: event.person_email.toLowerCase(),
    learner_name: event.learner_name || null,
    course_title: event.course_title,
    provider: system,
    source_system: system,
    external_id: event.external_id,
    external_url: event.external_url || null,
    completed_at: event.completed_at || null,
    score: event.score ?? null,
    passed: event.passed ?? null,
    duration_minutes: event.duration_minutes ?? null,
    status: "completed",
    imported_at: new Date().toISOString(),
    imported_by: "sync",
  };

  if (!existing) {
    const created = await serviceBase44.entities.ExternalLearningRecord.create(incoming);
    return { outcome: "created" as const, recordId: created?.id || null, ownership };
  }

  // Compare the fields that matter, not the whole payload.
  const drift: Array<{ field: string; local: string; external: string }> = [];
  const compare = (field: keyof InboundLearning, localKey: string) => {
    const next = (event as any)[field];
    const current = existing[localKey];
    if (next === null || next === undefined) return;
    if (String(next) !== String(current ?? "")) {
      drift.push({ field, local: String(current ?? ""), external: String(next) });
    }
  };
  compare("completed_at", "completed_at");
  compare("score", "score");
  compare("passed", "passed");

  if (!drift.length) {
    return { outcome: "unchanged" as const, recordId: existing.id, ownership };
  }

  if (ownership === "local") {
    for (const d of drift) {
      await raiseConflict(serviceBase44, {
        clientId: config.client_id,
        system,
        category,
        entityType: "ExternalLearningRecord",
        localId: existing.id,
        externalId: event.external_id,
        personEmail: existing.user_email,
        field: d.field,
        localValue: d.local,
        externalValue: d.external,
        ownership,
      });
    }
    return { outcome: "conflict" as const, recordId: existing.id, ownership };
  }

  await serviceBase44.entities.ExternalLearningRecord.update(existing.id, {
    completed_at: event.completed_at ?? existing.completed_at,
    score: event.score ?? existing.score,
    passed: event.passed ?? existing.passed,
    course_title: event.course_title || existing.course_title,
    external_url: event.external_url ?? existing.external_url,
    imported_at: new Date().toISOString(),
  });

  return { outcome: "updated" as const, recordId: existing.id, ownership };
}

/**
 * Deliver one outbound change to a configured system.
 *
 * The record is written before the call, so a failed delivery leaves a queued
 * row rather than losing the change.
 */
export async function deliverOutbound(
  serviceBase44: any,
  input: {
    config: any;
    system: string;
    category: string;
    entityType: string;
    localId: string;
    personEmail: string;
    payload: any;
    idempotencyKey: string;
  }
) {
  const entry = (input.config.sync_systems || []).find(
    (s: any) => s.system === input.system && s.category === input.category
  );

  if (!entry || entry.enabled === false || !entry.outbound_url) {
    return { delivered: false, reason: "SYSTEM_NOT_CONFIGURED" as const };
  }

  const { record, duplicate } = await beginSyncRecord(serviceBase44, {
    clientId: input.config.client_id,
    system: input.system,
    direction: "outbound",
    category: input.category,
    entityType: input.entityType,
    localId: input.localId,
    personEmail: input.personEmail,
    idempotencyKey: input.idempotencyKey,
    payload: input.payload,
    source: "action",
  });

  if (duplicate) {
    return { delivered: record.status === "applied", reason: "DUPLICATE" as const };
  }

  try {
    const response = await fetch(entry.outbound_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(entry.outbound_token ? { Authorization: `Bearer ${entry.outbound_token}` } : {}),
      },
      body: JSON.stringify({
        category: input.category,
        person_email: input.personEmail,
        payload: input.payload,
      }),
    });

    if (!response.ok) {
      await markSync(serviceBase44, record.id, {
        status: "failed",
        error: `HTTP ${response.status}`,
        attempts: (record.attempts || 1) + 1,
      });
      return { delivered: false, reason: "HTTP_ERROR" as const, status: response.status };
    }

    await markSync(serviceBase44, record.id, {
      status: "applied",
      applied_at: new Date().toISOString(),
    });
    await serviceBase44.entities.TeamsTenantConfig
      .update(input.config.id, { last_sync_at: new Date().toISOString() })
      .catch(() => {});

    return { delivered: true, reason: "OK" as const };
  } catch (error: any) {
    await markSync(serviceBase44, record.id, {
      status: "failed",
      error: String(error?.message || error).slice(0, 400),
      attempts: (record.attempts || 1) + 1,
    });
    return { delivered: false, reason: "NETWORK_ERROR" as const };
  }
}
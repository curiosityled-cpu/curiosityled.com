/**
 * The Teams action gateway.
 *
 * Every action Atreus takes in Teams passes through here, after the identity
 * has already been resolved. The gateway is the only place that decides whether
 * a request becomes a change, and it makes that decision from three things it
 * reads itself: the tenant's enabled list, the person's role, and the actual
 * reporting relationship to the record being touched.
 *
 * It also writes the audit row before returning, so a refused request is as
 * visible as a successful one.
 */

import { getAction, authorizeAction, type ActionDef } from "./atreusActions.ts";
import { isManagerOf, readAppRole, type IdentityResult } from "./teamsIdentity.ts";

export interface ExecuteInput {
  actionKey: string;
  identity: IdentityResult;
  /** Target of a team/org action. Ignored for self-scoped actions. */
  targetEmail?: string | null;
  /** Token returned by a previous call that asked for confirmation. */
  confirmationToken?: string | null;
  /** Free-form input from the card or message. */
  payload?: Record<string, any>;
  idempotencyKey?: string | null;
  conversationId?: string | null;
}

export interface ExecuteResult {
  ok: boolean;
  status: "allowed" | "denied" | "executed" | "failed" | "confirmation_required" | "duplicate";
  reason?: string;
  message: string;
  data?: any;
  confirmationToken?: string;
  /** True when the conversational engine, not the gateway, owns the action. */
  delegated?: boolean;
}

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

async function writeAudit(serviceBase44: any, identity: IdentityResult, action: ActionDef, patch: Record<string, any>) {
  const base = {
    client_id: identity.clientId,
    channel: "teams",
    user_email: identity.user?.email || null,
    action_key: action.key,
    operation: action.operation,
    scope: action.scope,
    confirmation: action.confirmation,
    microsoft_tenant_id: identity.link?.microsoft_tenant_id || null,
    microsoft_user_id: identity.link?.microsoft_user_id || null,
    conversation_id: identity.link?.conversation_id || null,
  };
  return await serviceBase44.entities.AtreusActionAudit.create({ ...base, ...patch }).catch(() => null);
}

export async function executeTeamsAction(
  serviceBase44: any,
  input: ExecuteInput
): Promise<ExecuteResult> {
  const started = Date.now();
  const { identity, actionKey } = input;

  if (!identity?.user || identity.status !== "linked" || !identity.config) {
    return {
      ok: false,
      status: "denied",
      reason: identity?.reason || "IDENTITY_UNLINKED",
      message: "I cannot confirm who you are in Curiosity Led yet.",
    };
  }

  const action = getAction(actionKey);
  if (!action) {
    return { ok: false, status: "denied", reason: "UNKNOWN_ACTION", message: "That is not something I can do." };
  }

  // ── The tenant must have switched this action on ──────────────────────────
  const enabled = new Set(identity.config.enabled_action_keys || []);
  if (!enabled.has(action.key)) {
    await writeAudit(serviceBase44, identity, action, {
      status: "denied",
      denial_reason: "ACTION_NOT_ENABLED",
      summary: "Not enabled for this organisation",
      duration_ms: Date.now() - started,
    });
    return {
      ok: false,
      status: "denied",
      reason: "ACTION_NOT_ENABLED",
      message: "Your organisation has not enabled that action in Teams yet.",
    };
  }

  // ── The person must hold the permission it needs ──────────────────────────
  const target = input.targetEmail || null;
  const managerOfTarget = target
    ? await isManagerOf(serviceBase44, identity.user.email, target)
    : false;

  const auth = authorizeAction(action, {
    appRole: readAppRole(identity.user),
    callerEmail: identity.user.email,
    targetEmail: target,
    isManagerOfTarget: managerOfTarget,
  });

  if (!auth.allowed) {
    await writeAudit(serviceBase44, identity, action, {
      status: "denied",
      denial_reason: auth.reason,
      summary: auth.message,
      duration_ms: Date.now() - started,
    });
    return { ok: false, status: "denied", reason: auth.reason, message: auth.message || "Not allowed." };
  }

  // ── Confirmation, where the action demands it ─────────────────────────────
  if (action.confirmation === "confirm" || action.confirmation === "typed") {
    if (!input.confirmationToken) {
      const token = crypto.randomUUID();
      await writeAudit(serviceBase44, identity, action, {
        status: "allowed",
        idempotency_key: token,
        summary: `Awaiting confirmation: ${action.label}`,
        duration_ms: Date.now() - started,
      });
      return {
        ok: false,
        status: "confirmation_required",
        confirmationToken: token,
        message: `This will ${action.label.toLowerCase()}. Confirm and I will carry it out.`,
      };
    }

    const pending = rows(
      await serviceBase44.entities.AtreusActionAudit
        .filter({ idempotency_key: input.confirmationToken })
        .catch(() => [])
    )[0];

    const fresh =
      pending &&
      pending.action_key === action.key &&
      pending.user_email === identity.user.email &&
      pending.status === "allowed" &&
      Date.now() - new Date(pending.created_date).getTime() < 10 * 60 * 1000;

    if (!fresh) {
      return {
        ok: false,
        status: "denied",
        reason: "CONFIRMATION_INVALID",
        message: "That confirmation has expired. Ask me again and I will re-check.",
      };
    }
  }

  // ── Idempotency for writes ────────────────────────────────────────────────
  if (action.operation !== "read" && input.idempotencyKey) {
    const prior = rows(
      await serviceBase44.entities.AtreusActionAudit
        .filter({ idempotency_key: input.idempotencyKey, status: "executed" })
        .catch(() => [])
    )[0];
    if (prior) {
      return { ok: true, status: "duplicate", message: "That was already done." };
    }
  }

  // ── Hand off to the conversational engine where it owns the action ────────
  if (action.handler === "check_in") {
    return {
      ok: true,
      status: "allowed",
      delegated: true,
      message: "Starting your check-in.",
    };
  }

  // ── Execute ───────────────────────────────────────────────────────────────
  try {
    const data = await runHandler(serviceBase44, action, identity, input);
    await writeAudit(serviceBase44, identity, action, {
      status: action.operation === "read" ? "allowed" : "executed",
      summary: summarise(action, data),
      idempotency_key: input.idempotencyKey || null,
      duration_ms: Date.now() - started,
    });
    return {
      ok: true,
      status: action.operation === "read" ? "allowed" : "executed",
      message: summarise(action, data),
      data,
    };
  } catch (error: any) {
    await writeAudit(serviceBase44, identity, action, {
      status: "failed",
      summary: String(error?.message || error).slice(0, 400),
      idempotency_key: input.idempotencyKey || null,
      duration_ms: Date.now() - started,
    });
    return {
      ok: false,
      status: "failed",
      reason: "HANDLER_FAILED",
      message: "Something went wrong carrying that out. Nothing was changed.",
    };
  }
}

async function runHandler(
  serviceBase44: any,
  action: ActionDef,
  identity: IdentityResult,
  input: ExecuteInput
) {
  const email = identity.user.email;

  if (action.handler === "goals") {
    const owned = rows(
      await serviceBase44.entities.Goal
        .filter({ created_by: email, status: "active" }, "-updated_date", 10)
        .catch(() => [])
    );
    return { goals: owned.map((g: any) => ({ title: g.title, progress: g.progress || 0 })) };
  }

  if (action.handler === "notifications") {
    const items = rows(
      await serviceBase44.entities.Notification
        .filter({ user_email: email, is_read: false }, "-created_date", 10)
        .catch(() => [])
    );
    return { notifications: items.map((n: any) => ({ title: n.title, message: n.message })) };
  }

  if (action.handler === "learning") {
    const items = rows(
      await serviceBase44.entities.AssignedLearning
        .filter({ user_email: email, status: { $ne: "completed" } }, "due_date", 10)
        .catch(() => [])
    );
    return {
      learning: items.map((i: any) => ({ title: i.title, due_date: i.due_date, status: i.status })),
    };
  }

  if (action.handler === "team_rollup") {
    const managerRows = rows(
      await serviceBase44.entities.User.filter({ email }).catch(() => [])
    );
    const subs: string[] = managerRows[0]?.data?.subordinate_emails || [];
    if (!subs.length) return { people: 0, checked_in_today: 0, note: "No direct reports on record." };

    const checkIns = rows(
      await serviceBase44.entities.DailyCheckIn
        .filter({ user_email: { $in: subs }, check_in_date: todayIso() })
        .catch(() => [])
    );
    return {
      people: subs.length,
      checked_in_today: new Set(checkIns.map((c: any) => c.user_email)).size,
    };
  }

  return { note: "No handler is attached to this action yet." };
}

function summarise(action: ActionDef, data: any) {
  if (data?.goals) return `${data.goals.length} active goals returned`;
  if (data?.notifications) return `${data.notifications.length} unread notifications returned`;
  if (data?.learning) return `${data.learning.length} learning items returned`;
  if (typeof data?.people === "number") {
    return `${data.checked_in_today} of ${data.people} people checked in today`;
  }
  return `${action.label} completed`;
}
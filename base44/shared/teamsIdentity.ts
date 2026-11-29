/**
 * Teams identity resolution.
 *
 * A Teams activity proves the request came through the bot channel. It does not
 * prove which Curiosity Led person is speaking. This module answers that second
 * question, server-side, from the Microsoft tenant and the Entra object id —
 * never from anything the caller sends as a claim.
 *
 * The order is deliberate:
 *
 *   1. The Microsoft tenant must have a config, and that config must be active.
 *      An unapproved tenant gets nothing, however convincing the message.
 *   2. A link already on file wins, because the Entra object id is stable while
 *      an email is not. A revoked or denied link stays closed.
 *   3. Only when there is no link does the work email get used, and only as a
 *      bootstrap: exactly one account in the same tenant, or it is not a match.
 *   4. Anything else becomes a visible row an administrator can resolve.
 *
 * Every failure returns a reason code, so the bot can say something true and the
 * console can explain the row.
 */

import { membershipClientId } from "./tenantContext.ts";

const ADMIN_ROLES = ["Admin Level 1", "Admin Level 2", "Super Administrator", "Platform Admin"];

export interface TeamsIdentityInput {
  microsoftTenantId?: string | null;
  microsoftUserId?: string | null;
  upn?: string | null;
  displayName?: string | null;
  conversationId?: string | null;
}

export type IdentityStatus =
  | "linked"
  | "needs_link"
  | "ambiguous"
  | "denied"
  | "tenant_blocked";

export interface IdentityResult {
  status: IdentityStatus;
  reason: string;
  user: any | null;
  link: any | null;
  config: any | null;
  clientId: string | null;
}

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function empty(status: IdentityStatus, reason: string): IdentityResult {
  return { status, reason, user: null, link: null, config: null, clientId: null };
}

function normaliseEmail(value?: string | null) {
  return (value || "").trim().toLowerCase();
}

function domainOf(email: string) {
  const at = email.indexOf("@");
  return at === -1 ? "" : email.slice(at + 1);
}

export function readAppRole(user: any) {
  return user?.app_role || user?.data?.app_role || null;
}

export function isOrgAdmin(user: any) {
  return ADMIN_ROLES.includes(readAppRole(user));
}

/** The client a person actually belongs to, whichever field holds it. */
export function userClientId(user: any) {
  return membershipClientId(user);
}

/**
 * Resolve a Teams activity to a Curiosity Led person.
 */
export async function resolveTeamsIdentity(
  serviceBase44: any,
  input: TeamsIdentityInput
): Promise<IdentityResult> {
  const tenantId = (input.microsoftTenantId || "").trim();
  const objectId = (input.microsoftUserId || "").trim();
  const upn = normaliseEmail(input.upn);

  if (!tenantId) return empty("tenant_blocked", "TEAMS_TENANT_MISSING");
  if (!objectId) return empty("denied", "TEAMS_USER_ID_MISSING");

  // ── 1. The tenant must be configured and approved ─────────────────────────
  const configs = rows(
    await serviceBase44.entities.TeamsTenantConfig
      .filter({ microsoft_tenant_id: tenantId })
      .catch(() => [])
  );
  const config = configs[0] || null;

  if (!config) return empty("tenant_blocked", "TENANT_NOT_CONFIGURED");
  if (config.status !== "active") return empty("tenant_blocked", "TENANT_NOT_APPROVED");

  // ── 2. A link on file is authoritative ────────────────────────────────────
  const existing = rows(
    await serviceBase44.entities.TeamsIdentityLink
      .filter({ microsoft_tenant_id: tenantId, microsoft_user_id: objectId })
      .catch(() => [])
  );
  const link = existing[0] || null;

  if (link) {
    if (link.status === "revoked" || link.status === "denied") {
      return { ...empty("denied", link.status_reason || "LINK_REVOKED"), link, config };
    }

    if (link.status === "active" && link.app_user_email) {
      const users = rows(
        await serviceBase44.entities.User.filter({ email: link.app_user_email }).catch(() => [])
      );
      const user = users[0] || null;

      // The person must still exist, and still be in this tenant. A person who
      // moved organisation keeps their link but loses access here.
      if (!user) {
        return { ...empty("needs_link", "LINKED_USER_MISSING"), link, config, clientId: config.client_id };
      }
      if (userClientId(user) !== config.client_id) {
        return { ...empty("denied", "LINKED_USER_OUTSIDE_TENANT"), link, config };
      }

      await touchLink(serviceBase44, link, input);
      return {
        status: "linked",
        reason: "LINKED",
        user,
        link,
        config,
        clientId: config.client_id,
      };
    }
  }

  // ── 3. Bootstrap from the work email, only when the tenant allows it ──────
  const mode = config.identity_mode || "hybrid";
  if (mode !== "admin_managed" && upn) {
    const allowed = (config.allowed_domains || []).map((d: string) => d.toLowerCase());
    if (allowed.length && !allowed.includes(domainOf(upn))) {
      return await recordPending(serviceBase44, config, input, link, "DOMAIN_NOT_ALLOWED");
    }

    const candidates = rows(
      await serviceBase44.entities.User.filter({ email: upn }).catch(() => [])
    );
    const inTenant = candidates.filter((u) => userClientId(u) === config.client_id);

    if (inTenant.length === 1) {
      const user = inTenant[0];
      const active = await upsertLink(serviceBase44, config, input, link, {
        status: "active",
        app_user_email: user.email,
        app_user_id: user.id,
        link_method: "verified_email",
        verified_email_match: true,
        status_reason: "VERIFIED_EMAIL_MATCH",
        linked_at: new Date().toISOString(),
      });
      return {
        status: "linked",
        reason: "VERIFIED_EMAIL_MATCH",
        user,
        link: active,
        config,
        clientId: config.client_id,
      };
    }

    if (inTenant.length > 1) {
      const ambiguous = await upsertLink(serviceBase44, config, input, link, {
        status: "ambiguous",
        app_user_email: null,
        app_user_id: null,
        link_method: "verified_email",
        verified_email_match: true,
        status_reason: "EMAIL_AMBIGUOUS",
      });
      return {
        status: "ambiguous",
        reason: "EMAIL_AMBIGUOUS",
        user: null,
        link: ambiguous,
        config,
        clientId: config.client_id,
      };
    }

    if (candidates.length > 0) {
      // The address exists in Curiosity Led, but in a different tenant.
      return await recordPending(serviceBase44, config, input, link, "EMAIL_OUTSIDE_TENANT");
    }
  }

  // ── 4. Nothing matched: a row for an administrator, and no access ─────────
  return await recordPending(serviceBase44, config, input, link, "EMAIL_NOT_MATCHED");
}

async function recordPending(
  serviceBase44: any,
  config: any,
  input: TeamsIdentityInput,
  link: any,
  reason: string
): Promise<IdentityResult> {
  const pending = await upsertLink(serviceBase44, config, input, link, {
    status: "pending",
    link_method: "verified_email",
    verified_email_match: false,
    status_reason: reason,
  });
  return {
    status: "needs_link",
    reason,
    user: null,
    link: pending,
    config,
    clientId: config.client_id,
  };
}

async function touchLink(serviceBase44: any, link: any, input: TeamsIdentityInput) {
  const patch: any = { last_seen_at: new Date().toISOString() };
  if (input.conversationId && input.conversationId !== link.conversation_id) {
    patch.conversation_id = input.conversationId;
  }
  if (input.upn && normaliseEmail(input.upn) !== link.microsoft_upn) {
    patch.microsoft_upn = normaliseEmail(input.upn);
  }
  await serviceBase44.entities.TeamsIdentityLink.update(link.id, patch).catch(() => {});
}

async function upsertLink(
  serviceBase44: any,
  config: any,
  input: TeamsIdentityInput,
  existing: any,
  patch: Record<string, any>
) {
  const now = new Date().toISOString();
  const base = {
    client_id: config.client_id,
    microsoft_tenant_id: input.microsoftTenantId,
    microsoft_user_id: input.microsoftUserId,
    microsoft_upn: normaliseEmail(input.upn),
    display_name: input.displayName || null,
    conversation_id: input.conversationId || null,
    last_seen_at: now,
    ...patch,
  };

  if (existing) {
    const updated = await serviceBase44.entities.TeamsIdentityLink
      .update(existing.id, base)
      .catch(() => null);
    return updated || { ...existing, ...base };
  }

  const created = await serviceBase44.entities.TeamsIdentityLink
    .create({ ...base, first_seen_at: now })
    .catch(() => null);
  return created;
}

/**
 * Whether `managerEmail` manages `targetEmail`, from records rather than claims.
 */
export async function isManagerOf(
  serviceBase44: any,
  managerEmail: string,
  targetEmail: string
): Promise<boolean> {
  const manager = normaliseEmail(managerEmail);
  const target = normaliseEmail(targetEmail);
  if (!manager || !target || manager === target) return false;

  const users = rows(
    await serviceBase44.entities.User.filter({ email: target }).catch(() => [])
  );
  const person = users[0];
  if (!person) return false;

  if (normaliseEmail(person.manager_email) === manager) return true;

  const managerRows = rows(
    await serviceBase44.entities.User.filter({ email: manager }).catch(() => [])
  );
  const subs = managerRows[0]?.data?.subordinate_emails;
  return Array.isArray(subs) && subs.map(normaliseEmail).includes(target);
}

/**
 * The 403-style answer the bot gives when identity is not settled. Each case
 * says what the person can do about it, instead of a generic refusal.
 */
export function identityMessage(result: IdentityResult): string {
  switch (result.reason) {
    case "TENANT_NOT_CONFIGURED":
      return "This Microsoft organisation is not connected to Curiosity Led yet. Ask your administrator to connect it.";
    case "TENANT_NOT_APPROVED":
      return "Your organisation's connection to Curiosity Led is paused. Please contact your administrator.";
    case "LINK_REVOKED":
      return "Your access to Curiosity Led from Teams was turned off. Ask your administrator to restore it.";
    case "EMAIL_AMBIGUOUS":
      return "Your work email matches more than one Curiosity Led account, so I cannot act as either. Your administrator needs to choose the right one.";
    case "EMAIL_OUTSIDE_TENANT":
      return "Your work email belongs to a different Curiosity Led organisation than this Microsoft tenant. Your administrator can link the accounts.";
    case "LINKED_USER_OUTSIDE_TENANT":
      return "Your Curiosity Led account is no longer in this organisation's tenant. Please contact your administrator.";
    case "LINKED_USER_MISSING":
      return "Your Curiosity Led account could not be found. Please contact your administrator.";
    case "DOMAIN_NOT_ALLOWED":
    case "EMAIL_NOT_MATCHED":
    default:
      return "I cannot match this Teams account to a Curiosity Led person yet. Ask your administrator to link it.";
  }
}
/**
 * Person-level access: may this caller read another person's private record?
 *
 * Used by the functions that aggregate one person's check-ins, coaching notes and
 * review data with the service role — where the entity's own owner-only rules are
 * bypassed and this check is the only boundary.
 *
 * Allowed: the person themselves; a platform administrator; an administrator of
 * the person's own organisation; anyone in the person's upward manager chain,
 * resolved from User.manager_email — never from the self-editable
 * `subordinate_emails` profile field.
 */
import { normalizeEmail } from "./checkInScope.ts";
import { resolveActiveClient } from "./tenantContext.ts";

const TENANT_ADMIN_ROLES = ["Admin Level 1", "Admin Level 2", "Super Administrator"];
const MAX_MANAGER_HOPS = 12;

function rowsOf(result: any): any[] {
  return Array.isArray(result) ? result : result?.items || [];
}

export async function canViewPerson(base44: any, user: any, subjectEmail: string) {
  const callerEmail = normalizeEmail(user?.email);
  const subject = normalizeEmail(subjectEmail);
  if (!callerEmail || !subject) return { allowed: false, reason: "missing" as const };

  const role = user?.app_role || user?.data?.app_role;

  if (callerEmail === subject) return { allowed: true, reason: "self" as const };
  if (role === "Platform Admin") return { allowed: true, reason: "platform_admin" as const };

  const tenant = await resolveActiveClient(base44, user).catch(() => null);
  const tenantId = tenant?.client_id || null;

  const svc = base44.asServiceRole;
  const person = rowsOf(
    await svc.entities.User.filter({ email: subject }, null, 1).catch(() => [])
  )[0];
  // Frontline staff never sign in, so they exist on the ICRoster rather than in
  // User — their manager link lives there.
  const staff = person
    ? null
    : rowsOf(await svc.entities.ICRoster.filter({ email: subject }, null, 1).catch(() => []))[0];

  if (!person && !staff) return { allowed: false, reason: "not_found" as const, tenantId };

  const personClient = person
    ? person.client_id ?? person?.data?.client_id ?? null
    : staff?.client_id ?? null;
  if (!tenantId || personClient !== tenantId) {
    return { allowed: false, reason: "tenant" as const, tenantId };
  }

  if (TENANT_ADMIN_ROLES.includes(role)) {
    return { allowed: true, reason: "tenant_admin" as const, tenantId };
  }

  if (staff) {
    return normalizeEmail(staff.manager_email) === callerEmail
      ? { allowed: true, reason: "roster_manager" as const, tenantId }
      : { allowed: false, reason: "not_manager" as const, tenantId };
  }

  // Walk up the manager chain from the person to the caller.
  const orgUsers = rowsOf(await svc.entities.User.list(null, 2000).catch(() => []));
  const managerByEmail = new Map<string, string>();
  for (const u of orgUsers) {
    const email = normalizeEmail(u?.email);
    if (!email) continue;
    const memberClient = u.client_id ?? u?.data?.client_id ?? null;
    if (memberClient !== tenantId) continue;
    const manager = normalizeEmail(u?.data?.manager_email || u?.manager_email);
    if (manager) managerByEmail.set(email, manager);
  }

  let current = managerByEmail.get(subject) || "";
  for (let hop = 0; current && hop < MAX_MANAGER_HOPS; hop++) {
    if (current === callerEmail) return { allowed: true, reason: "manager" as const, tenantId };
    const next = managerByEmail.get(current) || "";
    if (!next || next === current) break;
    current = next;
  }

  return { allowed: false, reason: "not_manager" as const, tenantId };
}
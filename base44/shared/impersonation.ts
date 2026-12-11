/**
 * impersonation — who a request is really acting for.
 *
 * Proxying ("sign in as") is a browser-side swap: the screens show the target
 * person while every backend call still carries the administrator's own token.
 * A function that must read or write the proxied person's owner-only records
 * therefore has to resolve that identity on the server — and it must not take
 * the browser's word for it. The caller has to hold an administrator role AND
 * an impersonation session that was actually opened for that person and has not
 * been closed. Only then is the request treated as the target's own.
 */

const IMPERSONATING_ROLES = ['Platform Admin', 'Super Administrator'];
/**
 * A proxy session older than this is treated as stale and refused. Sessions
 * opened before the exit path recorded its end were never closed, so the window
 * is deliberately generous — it bounds a forgotten session without refusing a
 * proxy someone is still working in.
 */
const MAX_SESSION_HOURS = 24 * 7;

export function normalizeEmail(value: unknown): string {
  return String(value || '').trim().toLowerCase();
}

export type ActingIdentity = {
  user: any;
  email: string;
  impersonated: boolean;
};

/**
 * Resolve the identity a request acts for.
 *
 * Returns { user, email, impersonated }, or null when the request asks to act
 * as someone the caller may not act as.
 */
export async function resolveActingUser(
  base44: any,
  caller: any,
  requestedEmail: unknown
): Promise<ActingIdentity | null> {
  const requested = normalizeEmail(requestedEmail);
  const callerEmail = normalizeEmail(caller?.email);

  if (!requested || requested === callerEmail) {
    return { user: caller, email: caller?.email || '', impersonated: false };
  }

  const role = caller?.app_role || caller?.data?.app_role || caller?.role;
  if (!IMPERSONATING_ROLES.includes(role)) return null;

  const svc = base44.asServiceRole;
  const since = new Date(Date.now() - MAX_SESSION_HOURS * 3600 * 1000).toISOString();

  // An open session is one that was started for this person and never closed.
  const logsRaw: any = await svc.entities.ImpersonationLog
    .filter({ admin_email: caller.email, ended_at: null }, '-started_at', 10)
    .catch(() => []);
  const logs = Array.isArray(logsRaw) ? logsRaw : logsRaw?.items || [];
  const open = logs.some(
    (l: any) =>
      normalizeEmail(l.target_user_email) === requested &&
      String(l.started_at || '') >= since
  );
  if (!open) return null;

  const foundRaw: any = await svc.entities.User
    .filter({ email: requestedEmail }, null, 5)
    .catch(() => []);
  let target = (Array.isArray(foundRaw) ? foundRaw : foundRaw?.items || [])[0];

  if (!target) {
    // Case differences between the stored address and the session log would
    // otherwise read as "not found".
    const allRaw: any = await svc.entities.User.list(null, 2000).catch(() => []);
    const all = Array.isArray(allRaw) ? allRaw : allRaw?.items || [];
    target = all.find((u: any) => normalizeEmail(u.email) === requested);
  }
  if (!target) return null;

  // A proxy session is only trusted inside the caller's own client: a Super
  // Administrator may not act as a person in another tenant, even when a stale
  // or out-of-scope session row exists for them. Fail closed when either side
  // has no client_id.
  if (role !== "Platform Admin") {
    const callerClient = caller?.client_id || caller?.data?.client_id || null;
    const targetClient = target?.client_id || target?.data?.client_id || null;
    if (!callerClient || callerClient !== targetClient) return null;
  }

  return { user: target, email: target.email, impersonated: true };
}
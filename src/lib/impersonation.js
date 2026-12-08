/**
 * Proxy-as-user detection for screens that keep their own local state.
 *
 * AuthContext replaces `user` with the proxied person, so any one-time setup
 * flow keyed off that person's records (Atreus tone onboarding, for example)
 * would otherwise fire for the admin who is proxying. The admin's choice is
 * recorded in localStorage by the proxy flow, so read it synchronously here.
 */
export function isImpersonating() {
  try {
    const parsed = JSON.parse(localStorage.getItem("impersonation") || "null");
    return !!parsed?.target_user_id;
  } catch {
    return false;
  }
}

/** The email of the person being proxied, or null when not proxying. */
export function impersonatedEmail() {
  try {
    const parsed = JSON.parse(localStorage.getItem("impersonation") || "null");
    return parsed?.target_user_id ? parsed?.target_email || null : null;
  } catch {
    return null;
  }
}

/**
 * Body fields a backend call needs so it can act for the proxied person.
 * Proxying is a browser-side swap, so the server still sees the administrator
 * unless the proxied identity is sent — and it verifies it there.
 */
export function actingAsPayload() {
  const email = impersonatedEmail();
  return email ? { acting_as_email: email } : {};
}
/**
 * Double opt-in for the public lead-capture forms.
 *
 * Those endpoints are public and email an address the visitor types in, so they
 * must never deliver branded content straight to it — otherwise the platform
 * becomes a relay for unsolicited mail. On submit the lead is stored and only a
 * signed confirmation link is emailed; the guide itself is sent when that link
 * is opened, which proves the recipient controls the inbox.
 */
import { signToken, verifyToken } from "./publicRequestToken.ts";
import { escapeHtml } from "./safeResponses.ts";

const LINK_TTL_MS = 24 * 60 * 60 * 1000;

export function leadSecret(): string {
  return (
    Deno.env.get("PUBLIC_REQUEST_TOKEN_SECRET") ||
    Deno.env.get("INTERNAL_FUNCTION_SECRET") ||
    ""
  );
}

export async function buildLeadConfirmLink(
  functionUrl: string,
  leadId: string,
  email: string,
  kind: string,
): Promise<string> {
  const secret = leadSecret();
  if (!secret || !leadId) return "";
  const token = await signToken(
    { lead_id: leadId, email, kind, exp: Date.now() + LINK_TTL_MS },
    secret,
  );
  return `${functionUrl}?lead_id=${encodeURIComponent(leadId)}&token=${encodeURIComponent(token)}`;
}

/** Verify a confirmation link. Returns { response } on failure, else the lead id + email. */
export async function readLeadConfirm(url: URL, kind: string) {
  const token = url.searchParams.get("token") || "";
  const leadId = url.searchParams.get("lead_id") || "";
  const secret = leadSecret();
  if (!secret) return { response: leadPage("Confirmation is not configured.", 500) };
  if (!token || !leadId) {
    return { response: leadPage("This confirmation link is incomplete.", 400) };
  }
  const payload = await verifyToken(token, secret);
  if (!payload || payload.kind !== kind || payload.lead_id !== leadId) {
    return { response: leadPage("This confirmation link is invalid.", 403) };
  }
  if (payload.exp && Date.now() > payload.exp) {
    return { response: leadPage("This link has expired. Please request the guide again.", 403) };
  }
  return { leadId, email: String(payload.email || "").toLowerCase(), response: null };
}

export function leadPage(message: string, status = 200): Response {
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Curiosity Led</title></head>
<body style="margin:0;background:#121317;font-family:Arial,Helvetica,sans-serif;color:#ffffff;">
<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
<div style="max-width:520px;width:100%;background:#1b1b22;border-radius:12px;padding:32px;">
<p style="margin:0 0 12px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#b9b9ff;font-weight:700;">Curiosity Led</p>
<h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:700;">${message}</h1>
<p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#c9c9d4;">You can close this tab and return to the site.</p>
</div></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/** The only email a public capture may send: a link the recipient must open. */
export function buildLeadConfirmEmail(
  firstName: string,
  guideLabel: string,
  confirmUrl: string,
) {
  // The first name comes from an anonymous public form: it is rendered inside a
  // branded email, so it is escaped here and never trusted as markup.
  const rawName = firstName || "there";
  const name = escapeHtml(rawName);
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#121317;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#121317;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
<tr><td style="background:#0202ff;padding:34px 36px;">
<p style="margin:0 0 12px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#ffffff;font-weight:700;">One quick step</p>
<h1 style="margin:0 0 16px;font-size:28px;line-height:1.15;color:#ffffff;font-weight:700;">Confirm your email, ${name}.</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#e6e6ff;">Click the button below and we will send your ${guideLabel} straight away.</p>
</td></tr>
<tr><td style="padding:28px 36px;">
<a href="${confirmUrl}" style="display:inline-block;background:#0202ff;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px;">Confirm and get the guide</a>
</td></tr>
<tr><td style="padding:0 36px 32px;">
<p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">If you did not ask for this, you can ignore this email and nothing else will be sent. The link expires in 24 hours.</p>
</td></tr>
<tr><td style="background:#0202ff;padding:22px 36px;">
<p style="margin:0;font-size:13px;color:#ffffff;font-weight:700;">Curiosity Led</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = `Confirm your email, ${rawName}.\n\nOpen this link and we will send your ${guideLabel} straight away:\n${confirmUrl}\n\nIf you did not ask for this, ignore this email. The link expires in 24 hours.`;
  return { html, text };
}
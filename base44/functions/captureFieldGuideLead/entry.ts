import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { escapeHtml } from '../../shared/safeResponses.ts';
import {
  buildLeadConfirmEmail,
  buildLeadConfirmLink,
  leadPage,
  readLeadConfirm,
} from '../../shared/leadCapture.ts';

const GUIDE_URL =
  'https://base44.app/api/apps/69d4650b54be3dc79a1fd0b9/files/mp/public/69d4650b54be3dc79a1fd0b9/de3cbfb4f_Curiosity-Led-Difficult-Conversations-Field-Guide.pdf';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;
const CONFIRM_URL = 'https://curiosity-led.base44.app/functions/captureFieldGuideLead';

/** The guide itself — sent only once the recipient has opened the confirmation link. */
function buildGuideHtml(firstName: string) {
  const safeFirstName = escapeHtml(firstName);
  return `<!doctype html><html><body style="margin:0;padding:0;background:#121317;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#121317;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
<tr><td style="background:#0202ff;padding:34px 36px;">
<p style="margin:0 0 12px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#ffffff;font-weight:700;">Difficult conversations field guide</p>
<h1 style="margin:0 0 16px;font-size:30px;line-height:1.15;color:#ffffff;font-weight:700;">Here is your field guide, ${safeFirstName}.</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#e6e6ff;">Six scripted openers, a three-step recovery move for defensiveness, and the four gates for deciding when to bring in HR.</p>
<a href="${GUIDE_URL}" style="display:inline-block;background:#ffffff;color:#0202ff;font-size:15px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px;">Download the PDF</a>
</td></tr>
<tr><td style="padding:32px 36px 8px;">
<p style="margin:0;font-size:16px;line-height:1.65;color:#6b7280;">Inside: the ten-minute prep worksheet, six worked scenarios, the recovery move, the escalation decision tree, the follow-up template, and a practice prompt you can paste into your AI assistant.</p>
</td></tr>
<tr><td style="padding:24px 36px 32px;">
<p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">You are receiving this because you requested the difficult conversations field guide from Curiosity Led. You can unsubscribe at any time.</p>
</td></tr>
<tr><td style="background:#0202ff;padding:22px 36px;">
<p style="margin:0;font-size:13px;color:#ffffff;font-weight:700;">Curiosity Led</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    // Confirmation link: this is what makes the public form a double opt-in.
    // The guide is only delivered to an address that opened the link we mailed.
    if (req.method === 'GET') {
      const confirm = await readLeadConfirm(new URL(req.url), 'field_guide');
      if (confirm.response) return confirm.response;
      const service = base44.asServiceRole;
      const rows = await service.entities.FieldGuideLead
        .filter({ id: confirm.leadId }, { limit: 1 })
        .catch(() => []);
      const lead = (Array.isArray(rows) ? rows : rows?.items || [])[0];
      if (!lead || String(lead.email || '').toLowerCase() !== confirm.email) {
        return leadPage('This link does not match a request.', 403);
      }
      const firstName = String(lead.full_name || '').trim().split(' ')[0] || 'there';
      try {
        await service.integrations.Core.SendEmail({
          to: lead.email,
          subject: 'Your difficult conversations field guide',
          html: buildGuideHtml(firstName),
          text: `Here is your field guide, ${firstName}.\n\nDownload the PDF: ${GUIDE_URL}\n\nInside: the ten-minute prep worksheet, six worked scenarios, the recovery move, the escalation decision tree, the follow-up template, and a practice prompt you can paste into your AI assistant.`,
          from_name: 'Curiosity Led',
          category: 'transactional',
        });
      } catch (emailFailure) {
        return leadPage('We could not send the guide just now. Please open the link again in a moment.', 502);
      }
      return leadPage('Your field guide is on its way. Check your inbox.');
    }

    const body = await req.json().catch(() => ({}));
    const fullName = String(body.full_name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
    const companyName = String(body.company_name || '').trim().slice(0, 160);
    const employeeCount = String(body.employee_count || '').trim().slice(0, 60);
    const sourcePage = String(body.source_page || '/blog').slice(0, 200);

    // Bot defence: the form records when it was opened. A script that POSTs
    // straight to this public endpoint has no plausible open time, so it is
    // refused before any branded email is sent to a third-party address.
    const openedAt = Number(body.opened_at || 0);
    const formAge = Date.now() - openedAt;
    if (!openedAt || formAge < 800 || formAge > 6 * 60 * 60 * 1000) {
      return Response.json({ error: 'Please reload the page and submit the form again.' }, { status: 400 });
    }

    if (fullName.length < 2) return Response.json({ error: 'Please enter your full name.' }, { status: 400 });
    if (!EMAIL_RE.test(email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    if (companyName.length < 2) return Response.json({ error: 'Please enter your company name.' }, { status: 400 });
    if (!employeeCount) return Response.json({ error: 'Please tell us roughly how many employees you have.' }, { status: 400 });
    if (body.consent !== true) {
      return Response.json({ error: 'Please tick the consent box so we can email you the guide.' }, { status: 400 });
    }

    const service = base44.asServiceRole;

    // This endpoint is public and emails an address the caller chooses, so it must
    // not become a relay: a per-IP guard inside this instance, plus durable
    // per-email and global limits counted from the lead records themselves.
    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';
    const nowMs = Date.now();
    if (!globalThis._leadCaptureRateLimit) globalThis._leadCaptureRateLimit = new Map();
    const rateMap = globalThis._leadCaptureRateLimit;
    const ipKey = `field_guide:${clientIp}`;
    const recentFromIp = (rateMap.get(ipKey) || []).filter((t) => nowMs - t < 3600000);
    if (recentFromIp.length >= 10) {
      return Response.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }
    recentFromIp.push(nowMs);
    rateMap.set(ipKey, recentFromIp);

    const rowsOf = (res: any) => (Array.isArray(res) ? res : res?.items || []);
    const oneHourAgo = new Date(nowMs - 3600000).toISOString();
    const [recentForEmail, recentGlobal] = await Promise.all([
      service.entities.FieldGuideLead
        .filter({ email, created_date: { $gte: oneHourAgo } }, { sort: '-created_date', limit: 5 })
        .catch(() => []),
      service.entities.FieldGuideLead
        .filter({ created_date: { $gte: oneHourAgo } }, { sort: '-created_date', limit: 61 })
        .catch(() => []),
    ]);
    if (rowsOf(recentForEmail).length >= 2 || rowsOf(recentGlobal).length >= 60) {
      return Response.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    const existing = await service.entities.FieldGuideLead.filter(
      { email },
      { sort: '-created_date', limit: 1 }
    );
    const existingItems = Array.isArray(existing) ? existing : existing?.items || [];
    const latest = existingItems[0];
    const isDuplicate =
      latest && Date.now() - new Date(latest.created_date).getTime() < DUPLICATE_WINDOW_MS;

    let leadId = latest?.id || null;
    if (!isDuplicate) {
      const created = await service.entities.FieldGuideLead.create({
        full_name: fullName,
        email,
        company_name: companyName,
        employee_count: employeeCount,
        consent_marketing: true,
        consent_at: new Date().toISOString(),
        resource: 'Difficult Conversations Field Guide',
        source_page: sourcePage,
      });
      leadId = created?.id || leadId;
    }

    const firstName = fullName.split(' ')[0];
    const confirmUrl = await buildLeadConfirmLink(CONFIRM_URL, leadId, email, 'field_guide');
    if (!confirmUrl) {
      return Response.json(
        { error: 'We saved your details but could not send the confirmation email. Please try again in a moment.' },
        { status: 502 }
      );
    }
    const confirmEmail = buildLeadConfirmEmail(
      firstName,
      'difficult conversations field guide',
      confirmUrl
    );

    try {
      await service.integrations.Core.SendEmail({
        to: email,
        subject: 'Confirm your email to get the field guide',
        html: confirmEmail.html,
        text: confirmEmail.text,
        from_name: 'Curiosity Led',
        category: 'transactional',
      });
    } catch (emailFailure) {
      return Response.json(
        { error: 'We saved your details but could not send the email. Please try again in a moment.' },
        { status: 502 }
      );
    }

    return Response.json({ success: true, confirmation_sent: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
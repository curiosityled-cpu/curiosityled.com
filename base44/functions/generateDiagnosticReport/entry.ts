import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import { jsPDF } from 'npm:jspdf@2.5.2';
import { getAppUrl } from '../../shared/safeResponses.ts';

// HMAC-SHA256 hex helper for signed verification tokens.
async function hmacHex(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Reframed as capabilities (outer edge = ideal/mature state).
const CONSTRUCT_LABELS_PDF = {
  signal_delay: "Early Signal Detection",
  support_friction: "Flow-of-Work Support",
  proof_defensibility: "Proof & Defensibility",
  fragmentation_admin: "System Cohesion",
  cost_of_inaction: "Proactive Cost Awareness",
};

// Shortened for the small PDF radar axis; the legend uses the full labels above.
const RADAR_LABELS_PDF = {
  signal_delay: "Early Signal",
  support_friction: "Flow-of-Work",
  proof_defensibility: "Proof & Def.",
  fragmentation_admin: "System Cohesion",
  cost_of_inaction: "Cost Awareness",
};

// BPO variant construct labels
const BPO_CONSTRUCT_LABELS_PDF = {
  performance_response: "Performance Response",
  coaching_cadence: "Coaching Cadence & Quality",
  operational_control: "Operational Control",
  follow_through: "Follow-through & Accountability",
  team_stability: "Team Stability Risk",
};

const BPO_RADAR_LABELS_PDF = {
  performance_response: "Perf. Response",
  coaching_cadence: "Coaching",
  operational_control: "Op. Control",
  follow_through: "Follow-thru",
  team_stability: "Team Stability",
};

// Variant-specific config
const VARIANT_CONFIG = {
  general: {
    source: "offer_diagnostic",
    emailSubject: "Your 90-Day Leadership Support Reboot Blueprint",
    pdfFooter: "Leadership Support Diagnostic",
    pageHeader: "LEADERSHIP SUPPORT DIAGNOSTIC",
    constructLabels: CONSTRUCT_LABELS_PDF,
    radarLabels: RADAR_LABELS_PDF,
  },
  bpo: {
    source: "bpo_diagnostic",
    emailSubject: "Your BPO Leadership Diagnostic Report",
    pdfFooter: "BPO Leadership Diagnostic",
    pageHeader: "BPO LEADERSHIP DIAGNOSTIC",
    constructLabels: BPO_CONSTRUCT_LABELS_PDF,
    radarLabels: BPO_RADAR_LABELS_PDF,
  },
};

// The diagnostic intake "area_of_focus" options don't all match the Prospect.role
// enum 1:1 ("People / People Ops" -> "People Ops", "Executive Leadership" ->
// "Executive Leader"). Map them so we never write an invalid enum value, which
// would fail schema validation and break report generation for those respondents.
const AREA_OF_FOCUS_TO_ROLE = {
  "HR": "HR",
  "Talent": "Talent",
  "L&D": "L&D",
  "People / People Ops": "People Ops",
  "Executive Leadership": "Executive Leader",
  "Other": "Other",
};

// BPO role mapping (BPO intake uses different role labels)
const BPO_ROLE_TO_PROSPECT_ROLE = {
  "Operations leader": "Other",
  "Site leader": "Other",
  "Team leader": "Other",
  "QA leader": "Other",
  "Training / enablement leader": "L&D",
  "Workforce / support leader": "Other",
  "People / HR leader": "HR",
  "Other": "Other",
};

// Push a *verified* diagnostic prospect into HubSpot CRM as a new contact.
//
// Two rules keep this safe on a publicly reachable function:
//   1. It only runs after the recipient opened the signed verification link, so
//      an anonymous caller can never name an address they do not control.
//   2. It only ever creates. An existing contact is left exactly as it is: a lead
//      form must never be able to rewrite a live CRM record's name or company.
async function pushProspectToHubspot(base44, leadInfo) {
  const { accessToken } = await base44.asServiceRole.connectors.getConnection("hubspot");
  if (!accessToken) throw new Error("HubSpot connection not available");

  const clean = (value, max) => String(value ?? "").trim().slice(0, max);

  const email = clean(leadInfo?.email, 254).toLowerCase();
  if (!email) throw new Error("No email provided for HubSpot contact");

  const firstName = clean(leadInfo?.firstName, 100);
  const fullName = clean(leadInfo?.name, 200);
  const lastName = fullName.startsWith(firstName) ? clean(fullName.slice(firstName.length), 100) : "";

  const props: Record<string, string> = { email, lifecyclestage: "lead" };
  if (firstName) props.firstname = firstName;
  if (lastName) props.lastname = lastName;
  const company = clean(leadInfo?.organization, 200);
  if (company) props.company = company;
  const phone = clean(leadInfo?.phone, 40);
  if (phone) props.phone = phone;

  const createRes = await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ properties: props }),
  });

  // 409 means the address is already a contact. Leave that record untouched.
  if (createRes.status === 409) return null;
  if (!createRes.ok) throw new Error(`HubSpot create failed: ${await createRes.text()}`);
  const created = await createRes.json();
  return created.id;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // ── Email verification redemption (GET ?verify_token=...&prospect_id=...) ──
    // The full report is only emailed after the recipient clicks a signed
    // verification link. This prevents the public endpoint from being used to
    // send platform-branded emails to arbitrary unverified addresses.
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const token = url.searchParams.get('verify_token');
      const prospectId = url.searchParams.get('prospect_id');
      const html = (msg: string) => new Response(`<html><body style="font-family:Arial,sans-serif;padding:40px"><h2>${msg}</h2></body></html>`, { status: 200, headers: { 'Content-Type': 'text/html' } });
      if (!token || !prospectId) return new Response('<html><body><h2>Invalid verification link.</h2></body></html>', { status: 400, headers: { 'Content-Type': 'text/html' } });
      const secret = Deno.env.get('PUBLIC_REQUEST_TOKEN_SECRET') || Deno.env.get('INTERNAL_FUNCTION_SECRET');
      if (!secret) return new Response('<html><body><h2>Verification is not configured. Contact the site administrator.</h2></body></html>', { status: 500, headers: { 'Content-Type': 'text/html' } });
      const expected = await hmacHex(prospectId, secret);
      if (!timingSafeHexEqual(token, expected)) return new Response('<html><body><h2>Invalid or expired verification link.</h2></body></html>', { status: 403, headers: { 'Content-Type': 'text/html' } });
      const prospects = await base44.asServiceRole.entities.Prospect.filter({ id: prospectId });
      const prospect = prospects[0];
      if (!prospect) return new Response('<html><body><h2>Verification link not found.</h2></body></html>', { status: 404, headers: { 'Content-Type': 'text/html' } });
      if (prospect.lead_status === 'blueprint_sent') return html('Your report has already been sent. Check your email.');

      // The one place a CRM contact may be created: the address is now proven to
      // belong to the person who submitted it. Never fatal — the report still goes.
      try {
        await pushProspectToHubspot(base44, {
          name: prospect.name,
          email: prospect.email,
          organization: prospect.organization || '',
          phone: prospect.phone || '',
        });
      } catch (hubspotError) {
        console.warn('HubSpot push skipped:', hubspotError.message);
      }

      const variant = prospect.diagnostic_variant || 'general';
      const vcfgV = VARIANT_CONFIG[variant] || VARIANT_CONFIG.general;
      const pdfUrlV = prospect.blueprint_pdf_url || null;
      const leadInfoV = { name: prospect.name, email: prospect.email, organization: prospect.organization || '' };
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: prospect.email,
          subject: vcfgV.emailSubject,
          html: buildEmailHtml(leadInfoV, pdfUrlV, variant),
        });
        await base44.asServiceRole.entities.Prospect.update(prospect.id, {
          lead_status: 'blueprint_sent',
          blueprint_sent_at: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('Verify-path email send failed:', e.message);
      }
      return html('Verified! Your leadership report is on its way to your inbox.');
    }

    let body = await req.json();
    // Handle wrapped payloads from different callers
    if (body.data) body = body.data;
    if (body.body) body = body.body;
    if (body.payload) body = body.payload;

    const {
      report,
      scores,
      lead_info,
      intake_answers,
      scored_responses,
      follow_up_answers,
    } = body;

    const variant = body.variant || "general";
    const vcfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.general;
    const isBpo = variant === "bpo";

    if (!report || !lead_info || !lead_info.email) {
      return Response.json(
        { error: "Missing required fields: report, lead_info, or lead_info.email" },
        { status: 400 }
      );
    }

    // Validate email format server-side too — client validation can be bypassed
    // on this public endpoint, and we don't want junk Prospects or failed sends.
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(lead_info.email || ""));
    if (!emailValid) {
      return Response.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    // Rate limiting: prevent abuse of this public endpoint.
    // Per-email: 5 reports/hour. Per-IP: 20/hour (blocks email bombing from one source).
    const rlKey = String(lead_info.email || '').toLowerCase();
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || req.headers.get('x-real-ip') || 'unknown';
    const ipKey = `ip:${clientIp}`;
    const now = Date.now();
    // Rate limiting: prevent abuse of this public endpoint.
    // Per-IP: in-memory, 20/hour (secondary defense within this isolate).
    // Per-email: durable via Prospect records, 5/hour (survives cold starts
    // and deploys, shared across all isolates — the primary email-bombing control).
    if (!globalThis._diagRateLimit) globalThis._diagRateLimit = new Map();
    const rl = globalThis._diagRateLimit;
    const ipRlEntry = (rl.get(ipKey) || []).filter(t => now - t < 3600000);
    if (ipRlEntry.length >= 20) {
      return Response.json({ error: 'Rate limit exceeded. Please try again later.' }, { status: 429 });
    }
    ipRlEntry.push(now);
    rl.set(ipKey, ipRlEntry);

    // Durable per-email rate limit: count Prospect records created in the
    // last hour for this email. This survives cold starts and deploys,
    // unlike the in-memory Map.
    const oneHourAgo = new Date(now - 3600000).toISOString();
    const recentProspects = await base44.asServiceRole.entities.Prospect.filter({
      email: rlKey,
      created_date: { $gte: oneHourAgo }
    });
    if (recentProspects.length >= 5) {
      return Response.json({ error: 'Rate limit exceeded. Please try again later.' }, { status: 429 });
    }

    // Durable global rate limit: cap total verification emails per hour across
    // all callers. This survives cold starts and isolates (unlike the in-memory
    // per-IP Map) and prevents email-bombing with rotating victim addresses.
    const recentGlobalProspects = await base44.asServiceRole.entities.Prospect.filter({
      created_date: { $gte: oneHourAgo }
    }, '-created_date', 101);
    if (recentGlobalProspects.length >= 100) {
      return Response.json({ error: 'Rate limit exceeded. Please try again later.' }, { status: 429 });
    }

    // ── Create Prospect FIRST (lead capture must never be blocked by PDF/email failures) ──
    // These values arrive from an anonymous caller, so they are trimmed and
    // length-capped before being stored.
    const cleanLead = (value, max) => String(value ?? "").trim().slice(0, max);
    const prospect = await base44.asServiceRole.entities.Prospect.create({
      name: cleanLead(lead_info.name, 200),
      email: cleanLead(lead_info.email, 254),
      organization: cleanLead(lead_info.organization, 200),
      phone: cleanLead(lead_info.phone, 40),
      role: isBpo
        ? (BPO_ROLE_TO_PROSPECT_ROLE[intake_answers?.role] || "Other")
        : (AREA_OF_FOCUS_TO_ROLE[intake_answers?.area_of_focus] || "Other"),
      source: vcfg.source,
      lead_status: "new",
      diagnostic_answers: {
        intake_answers,
        scored_responses,
        follow_up_answers,
        scores,
        consent: lead_info.consent ?? null,
      },
    });

    // ── HubSpot CRM ──
    // Deliberately not written here: this branch is reachable without a session,
    // so a contact is created only once the recipient opens the signed
    // verification link (see the GET branch). Fields kept for existing callers.
    const hubspot_contact_id = null;
    const hubspot_error = null;

    // ── Generate + upload PDF (non-fatal — a transient upload failure must not lose the lead) ──
    let pdf_url = null;
    let pdfError = null;
    try {
      const pdfBytes = generatePDF(report, scores, lead_info, variant);
      const fileName = isBpo
        ? `bpo-leadership-report-${Date.now()}.pdf`
        : `leadership-reboot-blueprint-${Date.now()}.pdf`;
      const file = new File([pdfBytes], fileName, { type: "application/pdf" });
      const uploadResult = await base44.asServiceRole.integrations.Core.UploadFile({ file });
      pdf_url = uploadResult.file_url;

      // ── Send a verification email (NOT the full report) ──
      // The full report is only emailed after the recipient clicks a signed
      // verification link, preventing this public endpoint from sending
      // platform-branded emails to arbitrary unverified addresses.
      try {
        const verifySecret = Deno.env.get('PUBLIC_REQUEST_TOKEN_SECRET') || Deno.env.get('INTERNAL_FUNCTION_SECRET');
        if (!verifySecret) throw new Error('Verification signing secret not configured');
        const verifyToken = await hmacHex(prospect.id, verifySecret);
        await base44.asServiceRole.entities.Prospect.update(prospect.id, {
          blueprint_pdf_url: pdf_url,
          diagnostic_variant: variant,
        });
        const verifyLink = `${getAppUrl()}/functions/generateDiagnosticReport?verify_token=${verifyToken}&prospect_id=${prospect.id}`;
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: lead_info.email,
          subject: 'Confirm your email to receive your leadership report',
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <h2 style="color:#1e40af">Confirm your email</h2>
            <p>Hi ${escapeHtml(lead_info.name || 'there')},</p>
            <p>Please confirm your email address to receive your ${escapeHtml(vcfg.pdfFooter)}.</p>
            <p><a href="${verifyLink}" style="display:inline-block;background-color:#2563eb;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold">Confirm &amp; Send My Report</a></p>
            <p style="color:#6b7280;font-size:14px">If you did not request this report, you can ignore this email.</p>
          </div>`,
        });
      } catch (verifyErr) {
        console.warn('Verification email send error:', verifyErr.message);
      }
    } catch (e) {
      pdfError = e.message;
      console.warn("PDF generation/upload failed (lead still captured):", pdfError);
    }

    // ── Create DiagnosticSession ──
    const session = await base44.asServiceRole.entities.DiagnosticSession.create({
      prospect_id: prospect?.id || null,
      respondent_name: lead_info.name || "",
      intake_answers: intake_answers || {},
      scored_responses: scored_responses || {},
      follow_up_answers: follow_up_answers || {},
      construct_scores: scores?.constructScores || {},
      overall_score: scores?.overallScore || 0,
      overall_label: scores?.overallLabel || "",
      mer_score: scores?.merScore || 0,
      mer_label: scores?.merLabel || "",
      lsc_score: scores?.lscScore || 0,
      lsc_label: scores?.lscLabel || "",
      top_2_pressure_points: scores?.top2PressurePoints || [],
      blueprint_priorities: scores?.blueprintPriorities || [],
      report_json: report,
      pdf_url,
      status: pdf_url ? "report_generated" : "scored",
      email_sent: false,
    });

    return Response.json({
      success: true,
      pdf_url,
      session_id: session.id,
      prospect_id: prospect?.id,
      hubspot_contact_id,
      hubspot_error,
      pdf_error: pdfError,
    });
  } catch (error) {
    console.error("generateDiagnosticReport error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

// ── PDF Generation ──
function generatePDF(report, scores, leadInfo, variant = "general") {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;
  const brandBlue = "#0202ff";
  const darkText = [10, 10, 10];
  const grayText = [102, 102, 102];
  const lightGray = [230, 230, 230];
  const isBpo = variant === "bpo";
  const vcfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.general;
  const lblConstructs = vcfg.constructLabels;
  const lblRadar = vcfg.radarLabels;

  let y = margin;

  // Helper: add text with wrapping
  function addText(text, fontSize, color, fontStyle, lineHeight, spacingAfter) {
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    doc.setFont("helvetica", fontStyle || "normal");
    const lines = doc.splitTextToSize(text, contentWidth);
    for (const line of lines) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight || fontSize * 1.4;
    }
    y += spacingAfter || 10;
  }

  // Helper: add a section header
  function sectionHeader(num, title) {
    if (y > pageHeight - 100) {
      doc.addPage();
      y = margin;
    }
    doc.setFontSize(9);
    doc.setTextColor(...hexToRgb(brandBlue));
    doc.setFont("helvetica", "bold");
    doc.text(`SECTION ${num}`, margin, y);
    y += 16;
    doc.setFillColor(...hexToRgb(brandBlue));
    doc.rect(margin, y - 12, 4, 22, "F");
    doc.setFontSize(16);
    doc.setTextColor(...darkText);
    doc.text(title, margin + 12, y);
    y += 26;
  }

  // Helper: score badge
  function scoreBadge(score, label, x, y) {
    const badgeWidth = 120;
    const badgeHeight = 60;
    doc.setFillColor(245, 247, 255);
    doc.roundedRect(x, y, badgeWidth, badgeHeight, 6, 6, "F");
    doc.setFontSize(28);
    doc.setTextColor(...hexToRgb(brandBlue));
    doc.setFont("helvetica", "bold");
    doc.text(String(score), x + 10, y + 32);
    doc.setFontSize(9);
    doc.setTextColor(...grayText);
    doc.setFont("helvetica", "normal");
    doc.text(label, x + 10, y + 48);
  }

  // Horizontal 0-100 score bar. Returns the y after the bar.
  function scoreBar(score, x, y, width) {
    const barH = 8;
    const pct = Math.max(0, Math.min(100, score || 0)) / 100;
    doc.setFillColor(235, 238, 245);
    doc.roundedRect(x, y, width, barH, 4, 4, "F");
    doc.setFillColor(...hexToRgb(brandBlue));
    const fillW = pct > 0 ? Math.max(width * pct, 4) : 0;
    if (fillW > 0) doc.roundedRect(x, y, fillW, barH, 4, 4, "F");
    return y + barH;
  }

  // Convert an angle (0 = top, clockwise) to a point on a circle.
  function polar(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  // Circular 0-100 gauge: gray ring + accent arc for the score portion.
  function drawGauge(cx, cy, r, score) {
    const segments = 120;
    const lineWidth = 10;
    doc.setLineWidth(lineWidth);
    doc.setDrawColor(228, 231, 235);
    doc.circle(cx, cy, r, "S");
    doc.setDrawColor(...hexToRgb(brandBlue));
    const progressSegs = Math.round(
      segments * (Math.max(0, Math.min(100, score || 0)) / 100)
    );
    for (let i = 0; i < progressSegs; i++) {
      const a1 = (360 * i) / segments;
      const a2 = (360 * (i + 1)) / segments;
      const p1 = polar(cx, cy, r, a1);
      const p2 = polar(cx, cy, r, a2);
      doc.line(p1.x, p1.y, p2.x, p2.y);
    }
  }

  // Five-axis radar: grid rings, axes, filled score polygon, labels.
  function drawRadar(cx, cy, r, values, labels) {
    const n = values.length;
    const angles = [];
    for (let i = 0; i < n; i++) angles.push((360 * i) / n);

    doc.setLineWidth(0.5);
    doc.setDrawColor(228, 231, 235);
    for (const frac of [0.33, 0.66, 1]) {
      const pts = angles.map((a) => polar(cx, cy, r * frac, a));
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        doc.line(a.x, a.y, b.x, b.y);
      }
    }
    for (const a of angles) {
      const p = polar(cx, cy, r, a);
      doc.line(cx, cy, p.x, p.y);
    }

    doc.setDrawColor(...hexToRgb(brandBlue));
    doc.setFillColor(230, 235, 255);
    doc.setLineWidth(1.5);
    const scorePts = values.map((v, i) =>
      polar(cx, cy, r * (Math.max(0, Math.min(100, v || 0)) / 100), angles[i])
    );
    // Fill the score polygon with triangles from the center, then stroke the outline.
    for (let i = 0; i < scorePts.length; i++) {
      const a = scorePts[i];
      const b = scorePts[(i + 1) % scorePts.length];
      doc.triangle(cx, cy, a.x, a.y, b.x, b.y, "F");
    }
    for (let i = 0; i < scorePts.length; i++) {
      const a = scorePts[i];
      const b = scorePts[(i + 1) % scorePts.length];
      doc.line(a.x, a.y, b.x, b.y);
    }

    doc.setLineWidth(0.5);
    doc.setFontSize(7);
    doc.setTextColor(...grayText);
    doc.setFont("helvetica", "normal");
    for (let i = 0; i < n; i++) {
      const p = polar(cx, cy, r + 10, angles[i]);
      doc.text(labels[i] || "", p.x, p.y, { align: "center" });
    }
  }

  // Helper: horizontal divider
  function divider() {
    doc.setDrawColor(...lightGray);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  }

  // ── Page 1: Title + respondent context ──
  const s1 = report.section1_title_context;

  // Top brand bar
  doc.setFillColor(...hexToRgb(brandBlue));
  doc.rect(0, 0, pageWidth, 6, "F");

  y = 60;
  doc.setFontSize(11);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  doc.text("CURIOSITY LED", margin, y);
  y += 16;
  doc.setFontSize(9);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  doc.text(vcfg.pageHeader, margin, y);
  y += 30;

  doc.setFontSize(24);
  doc.setTextColor(...darkText);
  doc.setFont("helvetica", "bold");
  const titleLines = doc.splitTextToSize(s1.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 30;

  doc.setFontSize(14);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  doc.text(s1.subtitle, margin, y);
  y += 30;

  divider();

  // Respondent context
  doc.setFontSize(10);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "bold");
  doc.text("PREPARED FOR", margin, y);
  y += 16;

  doc.setFontSize(14);
  doc.setTextColor(...darkText);
  doc.text(leadInfo.name || "Respondent", margin, y);
  y += 20;

  const ctx = s1.respondent;
  const contextLines = isBpo
    ? [
        `Role: ${ctx.role || "Not specified"}`,
        `Operation type: ${ctx.operation_type?.join(", ") || "Not specified"}`,
        `Populations in scope: ${ctx.populations_in_scope?.join(", ") || "Not specified"}`,
        `Operation size: ${ctx.operation_size || "Not specified"}`,
        `Outcomes under pressure: ${ctx.outcomes_under_pressure?.join(", ") || "Not specified"}`,
      ]
    : [
        `Area of focus: ${ctx.area_of_focus || "Not specified"}`,
        `Populations in scope: ${ctx.populations_in_scope?.join(", ") || "Not specified"}`,
        `Organization size: ${ctx.organization_size || "Not specified"}`,
      ];
  if (!isBpo && ctx.urgent_population) {
    contextLines.push(`Most urgent population: ${ctx.urgent_population}`);
  }

  doc.setFontSize(11);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  for (const line of contextLines) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 16;
  }
  y += 20;

  // How to read this report
  const htrLines = (report.how_to_read || []).map((l) =>
    doc.splitTextToSize(`\u2022 ${l}`, contentWidth - 24)
  );
  const htrHeight = 24 + htrLines.reduce((a, l) => a + l.length * 12, 0) + 8;
  if (y > pageHeight - htrHeight - 40) { doc.addPage(); y = margin; }
  doc.setFillColor(245, 247, 255);
  doc.roundedRect(margin, y, contentWidth, htrHeight, 6, 6, "F");
  doc.setFontSize(10);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  doc.text("HOW TO READ THIS REPORT", margin + 12, y + 18);
  doc.setFontSize(9);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  let hy = y + 32;
  for (const lines of htrLines) {
    doc.text(lines, margin + 12, hy);
    hy += lines.length * 12;
  }
  y += htrHeight + 14;
  if (report.criterion_note) {
    addText(report.criterion_note, 9, grayText, "italic", 12, 14);
  }

  // Overall score — gauge + radar
  const s2 = report.section2_overall_result;
  doc.setFontSize(10);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  doc.text("OVERALL SCORE", margin, y);
  y += 18;

  const gaugeR = 42;
  const gaugeCx = margin + gaugeR + 8;
  const gaugeCy = y + gaugeR + 6;
  drawGauge(gaugeCx, gaugeCy, gaugeR, s2.score);
  doc.setFontSize(22);
  doc.setTextColor(...darkText);
  doc.setFont("helvetica", "bold");
  doc.text(String(s2.score), gaugeCx, gaugeCy, { align: "center" });
  doc.setFontSize(9);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  doc.text("/100", gaugeCx, gaugeCy + 14, { align: "center" });
  doc.setFontSize(7);
  doc.text(isBpo ? "BPO LEADERSHIP SCORE" : "LEADERSHIP READINESS", gaugeCx, gaugeCy + gaugeR + 16, { align: "center" });

  const radarR = 54;
  const radarCx = pageWidth - margin - radarR - 10;
  const radarCy = gaugeCy;
  const constructKeys = Object.keys(scores.constructScores);
  const radarScores = constructKeys.map((k) => scores.constructScores[k]);
  const radarLabels = constructKeys.map((k) => lblRadar[k] || lblConstructs[k] || k);
  drawRadar(radarCx, radarCy, radarR, radarScores, radarLabels);

  y = Math.max(gaugeCy + gaugeR + 24, radarCy + radarR + 26) + 6;

  // Score legend — two-column grid beneath the radar, large & legible
  if (y > pageHeight - 80) { doc.addPage(); y = margin; }
  doc.setFontSize(9);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  doc.text("SCORE LEGEND", margin, y);
  y += 14;
  const legendCols = 2;
  const legendCellW = (contentWidth - 10) / legendCols;
  const legendCellH = 34;
  const legendGap = 8;
  for (let i = 0; i < constructKeys.length; i++) {
    const col = i % legendCols;
    const row = Math.floor(i / legendCols);
    const lx = margin + col * (legendCellW + 10);
    const ly = y + row * (legendCellH + legendGap);
    if (ly + legendCellH > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.setDrawColor(...lightGray);
    doc.setLineWidth(0.5);
    doc.roundedRect(lx, ly, legendCellW, legendCellH, 4, 4, "S");
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(lx, ly, legendCellW, legendCellH, 4, 4, "F");
    doc.setFontSize(9);
    doc.setTextColor(...grayText);
    doc.setFont("helvetica", "normal");
    const lbl = lblConstructs[constructKeys[i]] || radarLabels[i] || constructKeys[i];
    const maxLabelW = legendCellW - 48;
    const trimmed = doc.splitTextToSize(lbl, maxLabelW)[0];
    doc.text(trimmed, lx + 10, ly + legendCellH / 2 + 3);
    const scoreStr = String(radarScores[i] ?? 0);
    doc.setFontSize(13);
    doc.setTextColor(...darkText);
    doc.setFont("helvetica", "bold");
    doc.text(scoreStr, lx + legendCellW - 12, ly + legendCellH / 2 + 4, { align: "right" });
  }
  y += Math.ceil(constructKeys.length / legendCols) * (legendCellH + legendGap) + 6;

  doc.setFontSize(13);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  doc.text(s2.label, margin, y);
  y += 18;
  if (s2.what_it_measures) addText(`What this measures: ${s2.what_it_measures}`, 10, grayText, "normal", 14, 6);
  if (s2.what_100_looks_like) addText(`What 100 looks like: ${s2.what_100_looks_like}`, 10, darkText, "normal", 14, 4);
  if (s2.what_low_means) addText(`What 0 means: ${s2.what_low_means}`, 10, grayText, "normal", 14, 10);

  // ── Section 2: Overall result ──
  if (y > pageHeight - 150) { doc.addPage(); y = margin; }
  addText(s2.interpretation, 11, grayText, "normal", 16, 8);
  if (s2.context_insert) {
    addText(`Context: ${s2.context_insert}`, 10, grayText, "italic", 14, 8);
  }

  // ── The Five Dimensions ──
  doc.addPage();
  y = margin;
  doc.setFillColor(...hexToRgb(brandBlue));
  doc.rect(margin, y - 12, 4, 22, "F");
  doc.setFontSize(16);
  doc.setTextColor(...darkText);
  doc.setFont("helvetica", "bold");
  doc.text("The Five Dimensions Measured", margin + 12, y);
  y += 26;
  const bandLabels = (report.band_ranges || [])
    .map((b) => `${b.min}\u2013${b.max}: ${b.label}`)
    .join("     ");
  doc.setFontSize(9);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  doc.text(bandLabels, margin, y);
  y += 22;
  const constructDefs = report.score_definitions?.constructs || {};
  for (const key of Object.keys(scores.constructScores)) {
    if (y > pageHeight - 100) { doc.addPage(); y = margin; }
    const cscore = scores.constructScores[key];
    const cdef = constructDefs[key] || {};
    doc.setFontSize(12);
    doc.setTextColor(...darkText);
    doc.setFont("helvetica", "bold");
    doc.text(lblConstructs[key] || key, margin, y);
    const scoreStr = `${cscore}/100`;
    doc.setFontSize(13);
    doc.text(scoreStr, pageWidth - margin - doc.getTextWidth(scoreStr), y);
    y += 14;
    y = scoreBar(cscore, margin, y, contentWidth);
    y += 12;
    if (cdef.measures) addText(`What this measures: ${cdef.measures}`, 10, grayText, "normal", 14, 6);
    if (cdef.stronger) addText(`What stronger looks like: ${cdef.stronger}`, 9, hexToRgb(brandBlue), "italic", 13, 16);
  }

  if (isBpo) {
    // ── Section 3: Primary risk pattern ──
    doc.addPage();
    y = margin;
    sectionHeader(3, "Primary Risk Pattern");
    const s4b = report.section4_primary_pattern;
    addText(s4b.label, 16, darkText, "bold", 22, 8);
    addText(`${s4b.driving_construct_label} \u2014 Score: ${s4b.driving_score} (${s4b.status})`, 10, grayText, "normal", 14, 8);
    addText("What this means", 12, hexToRgb(brandBlue), "bold", 16, 6);
    addText(s4b.what_it_means, 11, grayText, "normal", 16, 6);
    if (s4b.what_may_drive_it) {
      addText("What may be driving it", 12, hexToRgb(brandBlue), "bold", 16, 6);
      addText(s4b.what_may_drive_it, 11, grayText, "normal", 16, 6);
    }
    if (s4b.what_is_at_stake) {
      addText("What is at stake", 12, hexToRgb(brandBlue), "bold", 16, 6);
      addText(s4b.what_is_at_stake, 11, grayText, "normal", 16, 6);
    }
    if (s4b.why_for_you) {
      addText(`Why this pattern first for you: ${s4b.why_for_you}`, 10, hexToRgb(brandBlue), "bold", 14, 8);
    }

    // ── Section 4: Secondary watch patterns ──
    doc.addPage();
    y = margin;
    sectionHeader(4, "Secondary Patterns to Watch");
    const s5b = report.section5_watch_patterns || [];
    for (const w of s5b) {
      if (y > pageHeight - 120) { doc.addPage(); y = margin; }
      addText(w.label, 14, darkText, "bold", 20, 6);
      addText(`${w.driving_construct_label} \u2014 Score: ${w.driving_score} (${w.status})`, 10, grayText, "normal", 14, 8);
      addText(w.explanation, 11, grayText, "normal", 16, 6);
      if (w.watch_because) {
        addText(w.watch_because, 10, hexToRgb(brandBlue), "bold", 14, 8);
      }
      divider();
    }

    // ── Section 5: What this likely means right now ──
    if (y > pageHeight - 120) { doc.addPage(); y = margin; }
    sectionHeader(5, "What This Likely Means Right Now");
    addText(report.section6_what_this_means.synthesis, 11, grayText, "normal", 16, 8);

    // ── Section 6: 90-Day plan ──
    doc.addPage();
    y = margin;
    sectionHeader(6, "Your 90-Day BPO Leadership Action Plan");
    const s7b = report.section7_90_day_plan;
    for (const priority of s7b) {
      if (y > pageHeight - 160) { doc.addPage(); y = margin; }
      addText(`Priority ${priority.priority}: ${priority.title}`, 14, darkText, "bold", 20, 6);
      addText(priority.why_it_matters, 10, grayText, "italic", 14, 10);
      addText("Days 1\u201330", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_1_30, 10, grayText, "normal", 14, 8);
      addText("Days 31\u201360", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_31_60, 10, grayText, "normal", 14, 8);
      addText("Days 61\u201390", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_61_90, 10, grayText, "normal", 14, 12);
      divider();
    }

    // ── Section 7: What to bring to leadership ──
    if (y > pageHeight - 140) { doc.addPage(); y = margin; }
    sectionHeader(7, "What to Bring to Leadership");
    const s8b = report.section8_what_to_bring_to_leadership;
    doc.setFontSize(10);
    doc.setTextColor(...grayText);
    doc.setFont("helvetica", "bold");
    doc.text("TALKING POINTS", margin, y);
    y += 16;
    for (const tp of s8b.talking_points) {
      addText(`\u2022 ${tp}`, 11, darkText, "normal", 15, 6);
    }
    y += 6;
    addText("Suggested framing:", 10, grayText, "bold", 14, 4);
    addText(s8b.framing_sentence, 11, darkText, "italic", 15, 10);

    // ── Section 8: Curiosity Led bridge ──
    y += 10;
    if (y > pageHeight - 120) { doc.addPage(); y = margin; }
    sectionHeader(8, "The Curiosity Led Bridge");
    const s9b = report.section9_curiosity_led_bridge;
    addText(s9b.sentence1, 11, grayText, "normal", 16, 6);
    addText(s9b.sentence2, 11, grayText, "normal", 16, 6);
    addText(s9b.sentence3, 11, darkText, "bold", 16, 10);
  } else {
    // ── Section 3: Manager Engagement Risk ──
    doc.addPage();
    y = margin;
    sectionHeader(3, "Manager Engagement Risk");
    const s3 = report.section3_manager_engagement_risk;
    const merDef = report.score_definitions?.derived?.manager_engagement_risk || {};
    doc.setFontSize(12);
    doc.setTextColor(...darkText);
    doc.setFont("helvetica", "bold");
    doc.text("Manager Engagement Risk", margin, y);
    const merStr = `${s3.score}/100`;
    doc.setFontSize(13);
    doc.text(merStr, pageWidth - margin - doc.getTextWidth(merStr), y);
    y += 13;
    y = scoreBar(s3.score, margin, y, contentWidth);
    y += 8;
    addText(s3.label, 13, hexToRgb(brandBlue), "bold", 18, 8);
    if (merDef.measures) addText(`What this measures: ${merDef.measures}`, 10, grayText, "normal", 14, 4);
    if (merDef.stronger) addText(`What stronger looks like: ${merDef.stronger}`, 9, hexToRgb(brandBlue), "italic", 13, 8);
    addText(s3.interpretation, 11, grayText, "normal", 16, 8);
    if (s3.friction_source) {
      addText(`Source of friction: ${s3.friction_source}`, 10, grayText, "italic", 14, 8);
    }

    // Leadership Story Coherence
    y += 10;
    const lsc = report.leadership_story_coherence;
    const lscDef = report.score_definitions?.derived?.leadership_story_coherence || {};
    doc.setFontSize(12);
    doc.setTextColor(...darkText);
    doc.setFont("helvetica", "bold");
    doc.text("Story Coherence", margin, y);
    const lscStr = `${lsc.score}/100`;
    doc.setFontSize(13);
    doc.text(lscStr, pageWidth - margin - doc.getTextWidth(lscStr), y);
    y += 13;
    y = scoreBar(lsc.score, margin, y, contentWidth);
    y += 8;
    addText(lsc.label, 13, hexToRgb(brandBlue), "bold", 18, 8);
    if (lscDef.measures) addText(`What this measures: ${lscDef.measures}`, 10, grayText, "normal", 14, 4);
    if (lscDef.stronger) addText(`What stronger looks like: ${lscDef.stronger}`, 9, hexToRgb(brandBlue), "italic", 13, 8);
    addText(lsc.interpretation, 11, grayText, "normal", 16, 8);

    // ── Section 4: Top 2 pressure points ──
    doc.addPage();
    y = margin;
    sectionHeader(4, "Top 2 Pressure Points");
    const s4 = report.section4_top_2_pressure_points;
    for (const pp of s4) {
      if (y > pageHeight - 120) { doc.addPage(); y = margin; }
      addText(pp.headline, 14, darkText, "bold", 20, 6);
      addText(`${pp.construct_label} \u2014 Score: ${pp.score} (${pp.band})`, 10, grayText, "normal", 14, 8);
      addText(pp.interpretation, 11, grayText, "normal", 16, 6);
      if (pp.specificity) {
        addText(pp.specificity, 10, darkText, "italic", 14, 6);
      }
      if (pp.why_for_you) {
        addText(`Why this rose to the top for you: ${pp.why_for_you}`, 10, hexToRgb(brandBlue), "bold", 14, 8);
      }
      if (pp.urgent_tie) {
        addText(pp.urgent_tie, 10, hexToRgb(brandBlue), "bold", 14, 10);
      }
      divider();
    }

    // ── Section 5: What this likely means right now ──
    if (y > pageHeight - 120) { doc.addPage(); y = margin; }
    sectionHeader(5, "What This Likely Means Right Now");
    addText(report.section5_what_this_means.synthesis, 11, grayText, "normal", 16, 8);

    // ── Section 6: 90-Day plan ──
    doc.addPage();
    y = margin;
    sectionHeader(6, "Your 90-Day Leadership Support Reboot Plan");
    const s6 = report.section6_90_day_plan;
    for (const priority of s6) {
      if (y > pageHeight - 160) { doc.addPage(); y = margin; }
      addText(`Priority ${priority.priority}: ${priority.title}`, 14, darkText, "bold", 20, 6);
      addText(priority.why_it_matters, 10, grayText, "italic", 14, 10);
      if (priority.why_for_you) {
        addText(`Why this is priority ${priority.priority} for you: ${priority.why_for_you}`, 10, hexToRgb(brandBlue), "bold", 14, 10);
      }
      addText("Days 1\u201330", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_1_30, 10, grayText, "normal", 14, 8);
      addText("Days 31\u201360", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_31_60, 10, grayText, "normal", 14, 8);
      addText("Days 61\u201390", 11, hexToRgb(brandBlue), "bold", 15, 4);
      addText(priority.days_61_90, 10, grayText, "normal", 14, 12);
      divider();
    }

    // ── Section 7: What to bring to leadership ──
    if (y > pageHeight - 140) { doc.addPage(); y = margin; }
    sectionHeader(7, "What to Bring to Leadership");
    const s7 = report.section7_what_to_bring_to_leadership;
    doc.setFontSize(10);
    doc.setTextColor(...grayText);
    doc.setFont("helvetica", "bold");
    doc.text("TALKING POINTS", margin, y);
    y += 16;
    for (const tp of s7.talking_points) {
      addText(`\u2022 ${tp}`, 11, darkText, "normal", 15, 6);
    }
    y += 6;
    addText("Suggested framing:", 10, grayText, "bold", 14, 4);
    addText(s7.framing_sentence, 11, darkText, "italic", 15, 10);

    // ── Section 8: Where implementation gets hard ──
    if (y > pageHeight - 120) { doc.addPage(); y = margin; }
    sectionHeader(8, "Where Implementation Usually Gets Hard");
    const s8 = report.section8_where_it_gets_hard;
    for (const bullet of s8.bullets) {
      addText(`\u2022 ${bullet}`, 11, grayText, "normal", 15, 8);
    }

    // ── Section 9: Curiosity Led bridge ──
    y += 10;
    if (y > pageHeight - 120) { doc.addPage(); y = margin; }
    sectionHeader(9, "The Curiosity Led Bridge");
    const s9 = report.section9_curiosity_led_bridge;
    addText(s9.sentence1, 11, grayText, "normal", 16, 6);
    addText(s9.sentence2, 11, grayText, "normal", 16, 6);
    addText(s9.sentence3, 11, darkText, "bold", 16, 10);
  }

  // Consultant call CTA
  y += 6;
  if (y > pageHeight - 80) { doc.addPage(); y = margin; }
  const consultUrl = "https://cal.com/curiosityled/discoverycall?overlayCalendar=true";
  addText(
    "Schedule a Consultation With Us — we'll walk through your results together, help you make sense of the findings, and work with you to strategize implementation at no cost.",
    11, grayText, "normal", 16, 8
  );
  doc.setFontSize(12);
  doc.setTextColor(...hexToRgb(brandBlue));
  doc.setFont("helvetica", "bold");
  const ctaText = "Schedule a Consultation With Us";
  doc.text(ctaText, margin, y);
  doc.link(margin, y - 12, doc.getTextWidth(ctaText), 16, { url: consultUrl });
  y += 18;
  doc.setFontSize(10);
  doc.setTextColor(...grayText);
  doc.setFont("helvetica", "normal");
  doc.text(consultUrl, margin, y);
  doc.link(margin, y - 12, doc.getTextWidth(consultUrl), 16, { url: consultUrl });
  y += 10;

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...lightGray);
    doc.setFont("helvetica", "normal");
    doc.text(
      isBpo
        ? "Curiosity Led \u00b7 BPO Leadership Diagnostic \u00b7 Confidential"
        : "Curiosity Led \u00b7 Leadership Support Diagnostic \u00b7 Confidential",
      margin,
      pageHeight - 20
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin - 50, pageHeight - 20);
  }

  return doc.output("arraybuffer");
}

// ── Email HTML ──
function escapeHtml(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function buildEmailHtml(leadInfo, pdfUrl, variant = "general") {
  const isBpo = variant === "bpo";
  const heading = isBpo ? "Your BPO Leadership Diagnostic Report" : "Your 90-Day Leadership Support Reboot Blueprint";
  const bodyText = isBpo
    ? "Your BPO Leadership Diagnostic report is ready. Based on your answers, we've assembled a tailored 90-day action plan covering your scores, your primary risk pattern, and concrete next steps."
    : "Your Leadership Reboot Diagnostic report is ready. Based on your answers, we've assembled a tailored 90-day plan covering your score, your top two growth blocks, and concrete next steps.";
  const footerLabel = isBpo ? "BPO Leadership Diagnostic" : "Leadership Support Diagnostic";
  const safeName = escapeHtml(leadInfo.name);
  return `
    <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #0a0a0a;">
        <div style="border-top: 4px solid #0202ff; padding-top: 30px;">
          <p style="font-size: 12px; font-weight: 600; letter-spacing: 0.15em; color: #0202ff; text-transform: uppercase;">Curiosity Led</p>
          <h1 style="font-size: 26px; font-weight: 700; margin: 16px 0 8px;">${heading}</h1>
          <p style="font-size: 16px; color: #666; margin: 0 0 24px;">Hi ${safeName || "there"},</p>
          <p style="font-size: 15px; line-height: 1.6; color: #444;">
            ${bodyText}
          </p>
          <div style="margin: 32px 0;">
            <a href="${pdfUrl}" download style="display: inline-block; background: #0202ff; color: #fff; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none;">
              Download My Blueprint (PDF)
            </a>
          </div>
          <p style="font-size: 14px; line-height: 1.6; color: #666;">
            The PDF is also attached to this email for your convenience. If you'd like to pressure-test the plan with our team, just reply to this email.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="font-size: 12px; color: #999;">
            Results are based on your answers and are not a promise of business performance.<br/>
            © 2026 Curiosity Led LLC · ${footerLabel}
          </p>
        </div>
      </body>
    </html>
  `;
}

// ── Utilities ──
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}
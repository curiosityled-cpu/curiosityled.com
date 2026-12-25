import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolveActiveClient, resolvePartnerClientIds } from '../../shared/tenantContext.ts';

/**
 * The app's own notification emails.
 *
 * Each message is written here, on the server, and can only be sent to someone
 * who is already a member of this app. The browser names a template and fills
 * a few fields, so the app can never be used to mail arbitrary addresses, and
 * every send is drawn from a fixed set of messages.
 */

const SUPPORT_ADDRESS = 'support@curiosityled.com';

const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const text = (v: unknown, max = 400) => String(v ?? '').trim().slice(0, max);

/**
 * Caller-supplied rich text becomes escaped plain text with line breaks: the
 * message is readable in the email, but no markup the caller wrote is ever
 * rendered, so a member cannot style a look-alike platform message.
 */
const plainText = (v: unknown, max = 4000) => {
  const raw = String(v ?? '')
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
  return escapeHtml(raw).replace(/\n/g, '<br/>');
};

/** The app's own hosts. A button in a platform-branded email may only point here. */
const APP_HOSTS = new Set([
  'curiosityled.ai',
  'www.curiosityled.ai',
  'curiosity-led.base44.app',
  'localhost',
  '127.0.0.1',
]);

/**
 * A caller-supplied link is embedded only when it points at this app. Anything
 * else — a look-alike sign-in page, a malware host — is dropped, so a member
 * can never place an off-platform button inside a platform-branded email.
 */
const safeHref = (v: unknown) => {
  try {
    const parsed = new URL(String(v ?? '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    if (!APP_HOSTS.has(parsed.hostname.toLowerCase())) return '';
    return escapeHtml(parsed.href);
  } catch {
    return '';
  }
};

/**
 * Templates that either assert authority over the recipient ("A Message from
 * Your Manager", "Performance Alert") or carry caller-written content and a
 * link in the app's own branding. Membership alone is not enough for these.
 */
const GATED_TEMPLATES = new Set([
  'manager_nudge',
  'escalation_notice',
  'form_assignment',
  'form_reminder',
  'share_analysis',
  'onboarding_plan_assigned',
  'meeting_invitation',
  'learning_assigned',
  'enrollment_invitation',
]);

/** Roles that may message anyone inside the organisation they administer. */
const AUTHORITY_ROLES = [
  'admin',
  'Platform Admin',
  'Super Administrator',
  'Admin Level 1',
  'Admin Level 2',
  'Partner Business Administrator',
];

const budget = new Map<string, number[]>();
function withinBudget(email: string) {
  const now = Date.now();
  const sent = (budget.get(email) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (sent.length >= 80) return false;
  sent.push(now);
  budget.set(email, sent);
  return true;
}

function bodyFor(task: string, input: Record<string, unknown>, senderName: string) {
  switch (task) {
    case 'assessment_reminder':
      return {
        subject: 'Reminder: Complete Your Leadership Assessment',
        body: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); padding: 30px; border-radius: 10px 10px 0 0;">
                <h2 style="color: white; margin: 0;">Assessment Reminder</h2>
              </div>
              <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
                <p style="color: #374151; line-height: 1.6;">Hi ${escapeHtml(input.name || 'there')},</p>
                <p style="color: #374151; line-height: 1.6; margin: 20px 0;">
                  This is a friendly reminder to complete your Leadership Index Assessment. Taking this assessment is an important step in your leadership development journey.
                </p>
                <p style="color: #374151; line-height: 1.6;">Best regards,<br/>The Curiosity Led Team</p>
              </div>
            </div>`,
      };

    case 'form_assignment': {
      const formUrl = safeHref(input.formUrl);
      return {
        subject: `Form Assignment: ${text(input.formTitle, 160)}`,
        body: `
            <h2>You have been assigned a form</h2>
            <p><strong>${escapeHtml(input.formTitle)}</strong></p>
            <p>${escapeHtml(input.formDescription || '')}</p>
            ${formUrl ? `<p><a href="${formUrl}" style="display: inline-block; padding: 10px 20px; background-color: #0202ff; color: white; text-decoration: none; border-radius: 5px;">Complete Form</a></p>
            <p>Or copy this link: ${formUrl}</p>` : ''}
          `,
      };
    }

    case 'form_reminder':
      return {
        subject: `Reminder: ${text(input.formTitle, 160)}`,
        body: plainText(input.message, 4000),
      };

    case 'participant_checkin':
      return {
        subject: 'Friendly Check-in: Your Leadership Development Progress',
        body: `Hi there,

We noticed you might benefit from a little encouragement on your leadership development journey.

You're currently at ${Number(input.progress) || 0}% progress, and we want to help you succeed!

Areas to focus on: ${escapeHtml(text(input.focusAreas, 400))}

Remember, consistent small steps lead to big transformations. Would you like to schedule a quick check-in with your program facilitator?

Keep growing,
Your Leadership Development Team`,
      };

    case 'participant_nudge':
      return {
        subject: "We're Here to Support Your Leadership Journey",
        body: `Hi there,

We noticed you've been busy, and we wanted to check in on your leadership development progress.

Taking small, consistent steps can make a big difference. Would you like to schedule a quick chat with your program facilitator to get back on track?

We're here to help you succeed!

Best regards,
Your Leadership Development Team`,
      };

    case 'celebrate_completion':
      return {
        subject: 'Congratulations on Your Achievement!',
        body: `Hi there,

Congratulations on completing your learning journey! This is a significant achievement in your leadership development.

Your dedication to growth and learning sets a great example. Keep up the amazing work!

Best regards,
Your Leadership Development Team`,
      };

    case 'onboarding_plan_assigned':
      return {
        subject: `New Onboarding Plan: ${text(input.planTitle, 160)}`,
        body: `
          <h2>Welcome to Your Onboarding Journey!</h2>
          <p>Hi there,</p>
          <p>${escapeHtml(input.assignerName || 'Your administrator')} has assigned you a new onboarding plan to help guide your success.</p>
          <h3>${escapeHtml(input.planTitle)}</h3>
          <p><strong>Duration:</strong> ${escapeHtml(input.durationDays || 'N/A')} days</p>
          <p><strong>Role:</strong> ${escapeHtml(input.targetRole || 'Not specified')}</p>
          ${input.description ? `<p>${escapeHtml(input.description)}</p>` : ''}
          <p>Log in to Curiosity Led to view your full plan and start your journey!</p>
          ${safeHref(input.planUrl) ? `<p><a href="${safeHref(input.planUrl)}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin-top: 16px;">View Your Plan</a></p>` : ''}
          <p>Best regards,<br/>The Curiosity Led Team</p>
        `,
      };

    case 'share_analysis':
      return {
        subject: text(input.subject, 160) || 'Strategic Analysis Shared With You',
        body: plainText(input.body, 8000),
      };

    case 'meeting_invitation':
      return {
        subject: `Meeting Invitation: ${text(input.title, 160)}`,
        body: `You've been invited to ${escapeHtml(text(input.title, 160))}

Date: ${escapeHtml(text(input.date, 60))}
Time: ${escapeHtml(text(input.time, 40))}
Duration: ${Number(input.duration) || 0} minutes
${input.location ? `Location: ${escapeHtml(text(input.location, 160))}\n` : ''}${input.description ? `\nDescription:\n${escapeHtml(text(input.description, 2000))}` : ''}

Organized by: ${escapeHtml(senderName)}`,
      };

    case 'enrollment_invitation':
      return {
        subject: `You're invited to enroll in ${text(input.entityName, 160)}`,
        body: `<h2>Enrollment Invitation</h2>
            <p>${escapeHtml(input.message || `You have been invited to enroll in ${text(input.entityName, 160)}.`)}</p>
            <p>Please log in to complete your enrollment.</p>
            <p>Best regards,<br/>${escapeHtml(senderName)}</p>`,
      };

    case 'account_deletion_request':
      return {
        subject: `Account Deletion Request - ${text(input.userEmail, 160)}`,
        body: `User ${escapeHtml(text(input.userEmail, 160))} has requested account deletion. Please process this request according to data privacy policies.`,
        };

        case 'manager_nudge':
        return {
        subject: text(input.subject, 160) || 'A Message from Your Manager',
        body: `Hi ${escapeHtml(text(input.recipientName, 120) || 'there')},

        ${plainText(input.message, 6000)}

        Best regards,
        ${escapeHtml(senderName)}`,
        };

        case 'escalation_notice':
        return {
        subject: `Performance Alert: ${text(input.memberName, 160) || text(input.memberEmail, 160)}`,
        body: `A team member has been escalated for attention.

        Team member: ${escapeHtml(text(input.memberName, 160) || text(input.memberEmail, 160))}
        Email: ${escapeHtml(text(input.memberEmail, 160))}

        Escalation reason:
        ${plainText(input.reason, 4000)}

        Escalated by: ${escapeHtml(senderName)}`,
        };

        case 'learning_assigned':
        return {
        subject: `New Learning Resource Assigned: ${text(input.resourceTitle, 160)}`,
        body: `Hi ${escapeHtml(text(input.recipientName, 120) || 'there')},

        A new learning resource has been assigned to you.

        Title: ${escapeHtml(text(input.resourceTitle, 160))}
        Priority: ${escapeHtml(text(input.priority, 40) || 'Normal')}
        ${input.dueDate ? `Due date: ${escapeHtml(text(input.dueDate, 60))}\n` : ''}${input.notes ? `\nNotes from your manager:\n${plainText(input.notes, 2000)}\n` : ''}
        You can access this resource in your dashboard.

        Best regards,
        Your Leadership Development Team`,
        };

        default:
        return null;
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user?.email) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!withinBudget(user.email)) {
      return Response.json({ error: 'Too many emails — try again shortly.' }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const task = String(body.task || '');
    const input = body.input && typeof body.input === 'object' ? body.input : {};

    const senderName = String(user.full_name || 'Curiosity Led').slice(0, 120);
    const template = bodyFor(task, input, senderName);
    if (!template) {
      return Response.json({ error: 'Unknown template' }, { status: 400 });
    }

    const svc = base44.asServiceRole;

    // The deletion request always goes to the app's own support address; every
    // other template may only reach someone who is already a member.
    let to = SUPPORT_ADDRESS;
    if (task !== 'account_deletion_request') {
      to = String(input.to || '').trim().toLowerCase();
      if (!to.includes('@')) {
        return Response.json({ error: 'A recipient is required' }, { status: 400 });
      }
      // The User entity reads only through the positional form.
      const found = await svc.entities.User.filter({ email: to }, '-created_date', 1, 0).catch(() => []);
      const rows = Array.isArray(found) ? found : [];
      if (!rows.length) {
        return Response.json({ error: 'Recipient is not a member of this app' }, { status: 403 });
      }

      // A gated template reaches the recipient in the app's branding with
      // caller-written content, so the sender must actually stand in a
      // relationship to them: an administrator of their organisation, their
      // own manager (or their report), or themselves. The relationship is read
      // from the stored manager_email, never a self-editable list.
      if (GATED_TEMPLATES.has(task)) {
        const recipient = rows[0];
        const senderRole = String(user.app_role || user.data?.app_role || user.role || '');
        const recipientClient = recipient.client_id ?? recipient.data?.client_id ?? null;
        // The sender's tenant and partner portfolio are resolved on the server.
        // `partner_client_ids` sits on the self-editable profile, so it can never
        // decide who a manager-impersonating email is allowed to reach.
        const senderClient = (await resolveActiveClient(base44, user)).client_id || null;
        const partnerClients = await resolvePartnerClientIds(base44, user);
        const sameEmail = (a: unknown, b: unknown) => {
          const left = String(a || '').toLowerCase().trim();
          return !!left && left === String(b || '').toLowerCase().trim();
        };

        const sameOrg =
          !!recipientClient &&
          (recipientClient === senderClient ||
            (Array.isArray(partnerClients) && partnerClients.includes(recipientClient)));

        // A manager message must travel down the stored manager edge: a report
        // may not send "A Message from Your Manager" to their own manager.
        const senderIsTheirManager = sameEmail(recipient.manager_email, user.email);
        const recipientIsTheirManager = sameEmail(
          user.data?.manager_email ?? user.manager_email,
          recipient.email
        );

        const allowed =
          senderRole === 'Platform Admin' ||
          (AUTHORITY_ROLES.includes(senderRole) && sameOrg) ||
          senderIsTheirManager ||
          (task !== 'manager_nudge' && recipientIsTheirManager) ||
          sameEmail(recipient.email, user.email);

        if (!allowed) {
          return Response.json(
            { error: 'This message can only be sent to your own team member' },
            { status: 403 }
          );
        }
      }
    }

    await svc.integrations.Core.SendEmail({
      to,
      subject: template.subject,
      body: template.body,
      from_name: task === 'account_deletion_request' ? 'Curiosity Led Platform' : senderName,
      category: 'transactional',
    });

    return Response.json({ success: true, sent: 1 });
  } catch (error) {
    console.error('sendAppEmail failed:', error);
    return Response.json(
      { error: (error as Error)?.message || 'Email could not be sent' },
      { status: 500 }
    );
  }
}
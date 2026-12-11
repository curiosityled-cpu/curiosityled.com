/**
 * helpEscalate — raises a support case from a Help conversation.
 *
 * Nothing is sent until the person confirms in the app, and what is sent is the
 * summary they reviewed. Credentials are stripped before the case is stored, so
 * a reviewer reading the case can never see a key or code the person pasted.
 * The case gets a short reference the person can quote, and Platform Admins are
 * notified — the person is never emailed anything they did not just read.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { appRoleOf, redactSecrets } from '../../shared/helpAccess.ts';
import { escapeHtml } from '../../shared/safeResponses.ts';

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeReference(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) out += REFERENCE_ALPHABET[bytes[i] % REFERENCE_ALPHABET.length];
  return `SUP-${out}`;
}

function firstLine(text: string): string {
  const line = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)[0] || 'Support request';
  // The first line becomes an email subject and a stored heading, so markup
  // characters are dropped rather than carried into either.
  return line.replace(/[<>]/g, '').slice(0, 180);
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const summary = redactSecrets(String(body?.summary || '')).slice(0, 4000).trim();
    if (summary.length < 10) {
      return Response.json({ error: 'Please describe the problem before sending it.' }, { status: 400 });
    }

    const pageContext = body?.page_context && typeof body.page_context === 'object' ? body.page_context : {};
    const role = appRoleOf(user);
    const caseReference = makeReference();
    const now = new Date().toISOString();

    const supportCase = await base44.asServiceRole.entities.SupportCase.create({
      case_reference: caseReference,
      user_email: user.email,
      user_name: user.full_name || user.display_name || user.email,
      client_id: user.data?.client_id || undefined,
      subject: firstLine(summary),
      summary,
      status: 'open',
      priority: 'normal',
      conversation_id: String(body?.conversation_id || '') || undefined,
      page_path: String(pageContext.path || '').slice(0, 200) || undefined,
      page_label: String(pageContext.page_label || '').slice(0, 120) || undefined,
      user_role: role || undefined,
      created_by_email: user.email,
    });

    // Keep the transcript with the case, so a reviewer sees the whole exchange.
    const conversationId = String(body?.conversation_id || '');
    if (conversationId) {
      const conversation = await base44.asServiceRole.entities.HelpConversation
        .get(conversationId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));

      if (conversation && (conversation.created_by_id === user.id || conversation.user_email === user.email)) {
        await base44.asServiceRole.entities.HelpConversation.update(conversationId, {
          status: 'escalated',
          case_id: supportCase.id,
          case_reference: caseReference,
          last_activity: now,
        }).catch(() => {});
      }
    }

    await base44.asServiceRole.entities.SupportActionAudit.create({
      request_id: crypto.randomUUID(),
      decision: 'executed',
      action_key: 'escalate_to_support',
      action_label: 'Raise a support case',
      actor_email: user.email,
      actor_role: role,
      target_user_email: user.email,
      source: 'user_self_service',
      authorized: true,
      authorization_basis: 'the person raised a case about their own experience',
      target_scope: `Support case ${caseReference}`,
      case_id: supportCase.id,
      conversation_id: conversationId || undefined,
      client_id: user.data?.client_id || undefined,
      result_summary: `Case ${caseReference} raised`,
      proposed_at: now,
      executed_at: now,
    }).catch(() => {});

    // Tell the people who can act on it. Failure here must not lose the case.
    try {
      const users = await base44.asServiceRole.entities.User.list();
      const admins = (users || []).filter(
        (u: any) => u.app_role === 'Platform Admin' || u.data?.app_role === 'Platform Admin'
      );

      if (admins.length) {
        // Everything below is written by the person who escalated, so it is
        // escaped before it enters the email: markup in a summary must never
        // render inside an official support notification.
        const safeName = escapeHtml(user.full_name || user.email);
        const safePage = escapeHtml(pageContext.page_label || pageContext.path || 'unknown');
        const safeRole = escapeHtml(role || 'unknown');
        const safeSummary = escapeHtml(summary);

        await base44.asServiceRole.entities.Notification.bulkCreate(
          admins.map((admin: any) => ({
            user_email: admin.email,
            type: 'nudge',
            title: `New support case ${caseReference}`,
            message: `${user.full_name || user.email} asked for help: ${firstLine(summary)}`,
            priority: 'high',
            status: 'pending',
            is_read: false,
            action_url: '/support-inbox',
            related_entity_type: 'SupportCase',
            related_entity_id: supportCase.id,
          }))
        );

        await Promise.allSettled(
          admins.slice(0, 5).map((admin: any) =>
            base44.asServiceRole.integrations.Core.SendEmail({
              to: admin.email,
              subject: `Support case ${caseReference} needs review`,
              body: [
                `${safeName} sent a help request.`,
                '',
                `Page: ${safePage}`,
                `Role: ${safeRole}`,
                '',
                safeSummary,
                '',
                `Open the support inbox to review it: https://curiosityled.ai/support-inbox`,
              ].join('\n'),
              category: 'transactional',
            })
          )
        );
      }
    } catch (notifyError) {
      // The case exists and is in the inbox; notification is best-effort.
    }

    return Response.json({ ok: true, case_reference: caseReference, case_id: supportCase.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
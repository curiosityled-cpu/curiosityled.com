/**
 * helpSupportConsole — the support reviewer's workspace.
 *
 * Every read and write here is gated on the server by canReviewSupport(), not by
 * what the browser chose to render. Reviews of other people's conversations
 * therefore stay closed to anyone the server does not name, whatever the client
 * asks for.
 *
 * Repairs run through the same allowlisted executor as a person's own fix, and
 * each one is written to the audit trail naming the reviewer, the person the
 * case is about, and the case it was done for.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  HELP_ACTIONS,
  canReviewSupport,
  appRoleOf,
  getHelpAction,
  publicActionView,
  redactSecrets,
} from '../../shared/helpAccess.ts';
import { executeHelpAction } from '../../shared/helpActions.ts';

const CASE_STATUSES = ['open', 'in_progress', 'waiting_on_user', 'resolved', 'closed'];
const RESOLUTION_TYPES = ['guidance', 'self_service', 'support_fix', 'no_action'];

function matches(haystack: string, needle: string) {
  if (!needle) return true;
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (!canReviewSupport(user)) {
      return Response.json({ error: 'You do not have access to the support inbox.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '');

    if (action === 'list_cases') {
      const query: any = {};
      if (body?.status && CASE_STATUSES.includes(body.status)) query.status = body.status;

      const page = await base44.asServiceRole.entities.SupportCase.filter(query, {
        sort: '-created_date',
        limit: 200,
      });
      const items = (page?.items || []).filter((c: any) =>
        matches(
          `${c.case_reference} ${c.subject} ${c.summary} ${c.user_email} ${c.page_label} ${c.user_role}`,
          String(body?.query || '').trim()
        )
      );
      return Response.json({ items });
    }

    if (action === 'list_conversations') {
      const page = await base44.asServiceRole.entities.HelpConversation.filter(
        {},
        { sort: '-last_activity', limit: 200 }
      );
      const items = (page?.items || [])
        .filter((c: any) =>
          matches(
            `${c.user_email} ${c.title} ${c.case_reference} ${c.page_context?.page_label}`,
            String(body?.query || '').trim()
          )
        )
        .map((c: any) => ({
          id: c.id,
          user_email: c.user_email,
          title: c.title,
          status: c.status,
          case_reference: c.case_reference,
          page_label: c.page_context?.page_label,
          message_count: c.message_count,
          last_activity: c.last_activity,
          helpful: c.helpful,
        }));
      return Response.json({ items });
    }

    if (action === 'get_case') {
      const caseId = String(body?.case_id || '');
      if (!caseId) return Response.json({ error: 'case_id is required' }, { status: 400 });

      const supportCase = await base44.asServiceRole.entities.SupportCase
        .get(caseId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!supportCase) return Response.json({ error: 'Case not found' }, { status: 404 });

      const [conversation, auditPage] = await Promise.all([
        supportCase.conversation_id
          ? base44.asServiceRole.entities.HelpConversation
              .get(supportCase.conversation_id)
              .catch(() => null)
          : Promise.resolve(null),
        base44.asServiceRole.entities.SupportActionAudit.filter(
          { case_id: caseId },
          { sort: '-proposed_at', limit: 50 }
        ).catch(() => ({ items: [] })),
      ]);

      return Response.json({
        case: supportCase,
        conversation: conversation
          ? {
              id: conversation.id,
              user_email: conversation.user_email,
              messages: conversation.messages || [],
              page_context: conversation.page_context,
            }
          : null,
        audit: auditPage?.items || [],
        repairs: Object.values(HELP_ACTIONS)
          .filter((a: any) => a.support_repair)
          .map((a: any) => publicActionView(a.key)),
      });
    }

    if (action === 'update_case') {
      const caseId = String(body?.case_id || '');
      if (!caseId) return Response.json({ error: 'case_id is required' }, { status: 400 });

      const supportCase = await base44.asServiceRole.entities.SupportCase
        .get(caseId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!supportCase) return Response.json({ error: 'Case not found' }, { status: 404 });

      const patch: any = { last_response_at: new Date().toISOString() };
      if (CASE_STATUSES.includes(body?.status)) patch.status = body.status;
      if (RESOLUTION_TYPES.includes(body?.resolution_type)) patch.resolution_type = body.resolution_type;
      if (typeof body?.resolution_note === 'string') {
        patch.resolution_note = redactSecrets(body.resolution_note).slice(0, 4000);
      }
      if (typeof body?.assigned_to_email === 'string') {
        patch.assigned_to_email = body.assigned_to_email.slice(0, 200);
      }
      if (patch.status === 'resolved' || patch.status === 'closed') {
        patch.resolved_at = new Date().toISOString();
      }

      const updated = await base44.asServiceRole.entities.SupportCase.update(caseId, patch);

      await base44.asServiceRole.entities.SupportActionAudit.create({
        request_id: crypto.randomUUID(),
        decision: 'executed',
        action_key: 'update_case_status',
        action_label: `Case set to ${patch.status || supportCase.status}`,
        actor_email: user.email,
        actor_role: appRoleOf(user),
        target_user_email: supportCase.user_email,
        source: 'support_repair',
        authorized: true,
        authorization_basis: 'support reviewer',
        target_scope: `Support case ${supportCase.case_reference}`,
        case_id: caseId,
        result_summary: patch.resolution_note
          ? redactSecrets(patch.resolution_note).slice(0, 400)
          : `Status: ${patch.status || supportCase.status}`,
        proposed_at: new Date().toISOString(),
        executed_at: new Date().toISOString(),
      }).catch(() => {});

      // The person should never have to guess that something changed.
      if (patch.status && patch.status !== supportCase.status) {
        await base44.asServiceRole.entities.Notification.create({
          user_email: supportCase.user_email,
          type: 'reminder',
          title: `Support case ${supportCase.case_reference} updated`,
          message:
            patch.status === 'waiting_on_user'
              ? 'Support has a question for you. Open Help → My requests to reply.'
              : `Your support case is now ${patch.status.replace(/_/g, ' ')}.`,
          priority: 'medium',
          status: 'pending',
          is_read: false,
          action_url: `/help/request/${caseId}`,
        }).catch(() => {});
      }

      return Response.json({ case: updated });
    }

    if (action === 'run_repair') {
      const caseId = String(body?.case_id || '');
      const actionKey = String(body?.action_key || '');
      if (!caseId || !actionKey) {
        return Response.json({ error: 'case_id and action_key are required' }, { status: 400 });
      }

      const definition = getHelpAction(actionKey);
      if (!definition || !definition.support_repair) {
        return Response.json({ error: 'That repair is not permitted.' }, { status: 403 });
      }

      const supportCase = await base44.asServiceRole.entities.SupportCase
        .get(caseId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!supportCase) return Response.json({ error: 'Case not found' }, { status: 404 });

      const now = new Date().toISOString();
      let result;
      try {
        result = await executeHelpAction({
          base44,
          actionKey,
          targetUserEmail: supportCase.user_email,
        });
      } catch (error) {
        await base44.asServiceRole.entities.SupportActionAudit.create({
          request_id: crypto.randomUUID(),
          decision: 'failed',
          action_key: actionKey,
          action_label: definition.label,
          actor_email: user.email,
          actor_role: appRoleOf(user),
          target_user_email: supportCase.user_email,
          source: 'support_repair',
          authorized: true,
          authorization_basis: 'support reviewer',
          target_scope: definition.scope,
          case_id: caseId,
          error: redactSecrets(error?.message || 'Unknown error').slice(0, 1000),
          proposed_at: now,
          executed_at: now,
        }).catch(() => {});
        return Response.json({ ok: false, message: 'The repair could not be applied.' });
      }

      await base44.asServiceRole.entities.SupportActionAudit.create({
        request_id: crypto.randomUUID(),
        decision: result.ok ? 'executed' : 'failed',
        action_key: actionKey,
        action_label: definition.label,
        actor_email: user.email,
        actor_role: appRoleOf(user),
        target_user_email: supportCase.user_email,
        source: 'support_repair',
        authorized: true,
        authorization_basis: 'support reviewer',
        target_scope: definition.scope,
        case_id: caseId,
        result_summary: redactSecrets(result.message).slice(0, 1000),
        proposed_at: now,
        executed_at: now,
      }).catch(() => {});

      await base44.asServiceRole.entities.SupportCase.update(caseId, {
        last_response_at: now,
      }).catch(() => {});

      return Response.json({ ok: result.ok, message: result.message });
    }

    if (action === 'get_conversation') {
      const conversationId = String(body?.conversation_id || '');
      if (!conversationId) {
        return Response.json({ error: 'conversation_id is required' }, { status: 400 });
      }

      const conversation = await base44.asServiceRole.entities.HelpConversation
        .get(conversationId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!conversation) return Response.json({ error: 'Conversation not found' }, { status: 404 });

      return Response.json({
        conversation: {
          id: conversation.id,
          user_email: conversation.user_email,
          title: conversation.title,
          status: conversation.status,
          case_reference: conversation.case_reference,
          messages: conversation.messages || [],
          page_context: conversation.page_context,
          last_activity: conversation.last_activity,
        },
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
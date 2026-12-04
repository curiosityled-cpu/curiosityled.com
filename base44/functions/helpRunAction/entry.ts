/**
 * helpRunAction — runs a fix the person approved in Help mode.
 *
 * The screen only ever sends the request id it was given. Everything that
 * decides whether the change is allowed is re-derived here, at the moment of
 * execution: who is asking, whether the proposal belongs to them, whether the
 * proposal is still unapproved, and whether the action is one a person may run
 * for themselves. A request id cannot be replayed (the audit row records the
 * outcome), and it cannot be pointed at anyone else's records.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getHelpAction, appRoleOf, redactSecrets } from '../../shared/helpAccess.ts';
import { executeHelpAction } from '../../shared/helpActions.ts';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const requestId = String(body?.request_id || '').slice(0, 120);
    if (!requestId) return Response.json({ error: 'request_id is required' }, { status: 400 });

    const auditPage = await base44.asServiceRole.entities.SupportActionAudit.filter(
      { request_id: requestId },
      { limit: 1 }
    );
    const audit = auditPage?.items?.[0] || null;
    if (!audit) return Response.json({ error: 'That request was not found.' }, { status: 404 });

    // The proposal must belong to the person approving it.
    if (audit.actor_email !== user.email) {
      return Response.json({ error: 'This request belongs to someone else.' }, { status: 403 });
    }

    // A fix can only ever run against the person's own records.
    if (audit.target_user_email && audit.target_user_email !== user.email) {
      return Response.json({ error: 'This fix is not available for your records.' }, { status: 403 });
    }

    // Already handled: return the recorded outcome instead of running it twice.
    if (audit.decision !== 'proposed') {
      return Response.json({
        ok: audit.decision === 'executed',
        message: audit.result_summary || 'This fix has already been handled.',
        request_id: requestId,
        replayed: true,
      });
    }

    const action = getHelpAction(audit.action_key);
    if (!action || !action.self_service) {
      await base44.asServiceRole.entities.SupportActionAudit.update(audit.id, {
        decision: 'denied',
        executed_at: new Date().toISOString(),
        authorized: false,
        error: 'Action is not available as a self-service fix.',
      }).catch(() => {});
      return Response.json({ error: 'That fix is not available.' }, { status: 403 });
    }

    let result;
    try {
      result = await executeHelpAction({
        base44,
        actionKey: action.key,
        targetUserEmail: user.email,
      });
    } catch (error) {
      await base44.asServiceRole.entities.SupportActionAudit.update(audit.id, {
        decision: 'failed',
        executed_at: new Date().toISOString(),
        error: redactSecrets(error?.message || 'Unknown error').slice(0, 1000),
      }).catch(() => {});
      return Response.json(
        { ok: false, message: 'The change could not be applied. Nothing was altered.' },
        { status: 200 }
      );
    }

    await base44.asServiceRole.entities.SupportActionAudit.update(audit.id, {
      decision: result.ok ? 'executed' : 'failed',
      executed_at: new Date().toISOString(),
      authorized: true,
      actor_role: appRoleOf(user),
      result_summary: redactSecrets(result.message).slice(0, 1000),
    }).catch(() => {});

    return Response.json({ ok: result.ok, message: result.message, request_id: requestId });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { mergeUserInto } from '../../shared/userMerge.ts';

const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 2'];

/**
 * Merges one person's duplicate account into the account being kept.
 *
 * Everything that belongs to the duplicate moves across, memberships are
 * combined, and the duplicate is suspended with a note of where it went. The
 * caller must be able to write both accounts.
 */
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!currentUser) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ADMIN_ROLES.includes(currentUser.app_role)) {
      return Response.json({ error: 'Unauthorized - Admin access required' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const primaryId = body.primary_user_id;
    const duplicateId = body.duplicate_user_id;
    if (!primaryId || !duplicateId) {
      return Response.json({ error: 'Both accounts are required' }, { status: 400 });
    }
    if (primaryId === duplicateId) {
      return Response.json({ error: 'Choose two different accounts' }, { status: 400 });
    }

    const found = await base44.asServiceRole.entities.User.filter({ id: { $in: [primaryId, duplicateId] } });
    const users = Array.isArray(found) ? found : found?.items || [];
    const primary = users.find((u: any) => u.id === primaryId);
    const duplicate = users.find((u: any) => u.id === duplicateId);
    if (!primary || !duplicate) return Response.json({ error: 'Account not found' }, { status: 404 });
    if (!primary.email || !duplicate.email) {
      return Response.json({ error: 'Both accounts need an email address' }, { status: 400 });
    }

    // Which clients may this caller write to? Fail closed when their own tenant
    // scope is missing, so an unset field can never widen access.
    let allowedClientIds: string[] | null = null;
    if (currentUser.app_role === 'Platform Admin') {
      allowedClientIds = null;
    } else if (currentUser.app_role === 'Partner Business Administrator') {
      if (!currentUser.partner_id) {
        return Response.json({ error: 'Access denied — partner scope required' }, { status: 403 });
      }
      const clients = await base44.asServiceRole.entities.Client.filter({ partner_id: currentUser.partner_id });
      allowedClientIds = (clients || []).map((c: any) => c.id);
    } else {
      if (!currentUser.client_id) {
        return Response.json({ error: 'Access denied — tenant membership required' }, { status: 403 });
      }
      allowedClientIds = [currentUser.client_id];
    }
    const isAllowed = (id: string) => !allowedClientIds || allowedClientIds.includes(id);
    const clientIdsOf = (u: any) => {
      const list = Array.isArray(u?.client_ids) ? u.client_ids : [];
      if (list.length) return list;
      return u?.client_id ? [u.client_id] : [];
    };
    const inScope = (u: any) => isAllowed(u.client_id) || clientIdsOf(u).some(isAllowed);
    if (!inScope(primary) || !inScope(duplicate)) {
      return Response.json({ error: 'Access denied - Account not in your organization' }, { status: 403 });
    }
    if (duplicate.email === currentUser.email) {
      return Response.json({ error: 'You cannot merge away the account you are signed in with' }, { status: 400 });
    }

    const result = await mergeUserInto(base44, {
      primary,
      duplicate,
      actorEmail: currentUser.email,
    });

    await base44.asServiceRole.entities.ActivityLog.create({
      timestamp: new Date().toISOString(),
      initiator_user_email: currentUser.email,
      action_type: 'USER_ROLE_CHANGE',
      target_user_email: primary.email,
      client_id: currentUser.client_id || primary.client_id || 'platform',
      metadata: {
        action: 'merge_users',
        kept: primary.email,
        merged: duplicate.email,
        records_moved: result.totalMoved,
      },
    }).catch(() => null);

    return Response.json({ success: true, ...result });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}
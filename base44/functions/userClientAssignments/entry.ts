import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { setUserClient } from '../../shared/tenantContext.ts';

const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 2'];

/**
 * Saves an employee's editable name and their client / customer memberships.
 *
 * A person may belong to several clients at once (shared membership, not a
 * switch). Membership of the client itself means administrative staff who work
 * across every customer it serves; membership of a customer is recorded as an
 * EmployeeAssignment row, which also carries the optional email they use at
 * that customer. The account email is never touched — it stays their login.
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
    const userId = body.userId;
    if (!userId) return Response.json({ error: 'userId is required' }, { status: 400 });

    const found = await base44.asServiceRole.entities.User.filter({ id: userId });
    const targetUser = Array.isArray(found) ? found[0] : found?.items?.[0];
    if (!targetUser) return Response.json({ error: 'User not found' }, { status: 404 });

    const allClients = await base44.asServiceRole.entities.Client.list();
    const clientIdsOf = (u) => {
      const list = Array.isArray(u?.client_ids) ? u.client_ids : [];
      if (list.length) return list;
      return u?.client_id ? [u.client_id] : [];
    };

    // Which clients may this caller write to? Fail closed when the caller's own
    // tenant scope is missing, so an unset field can never widen access.
    let allowedClientIds: string[] | null = null;
    if (currentUser.app_role === 'Platform Admin') {
      allowedClientIds = null;
    } else if (currentUser.app_role === 'Partner Business Administrator') {
      if (!currentUser.partner_id) {
        return Response.json({ error: 'Access denied — partner scope required' }, { status: 403 });
      }
      allowedClientIds = allClients.filter((c) => c.partner_id === currentUser.partner_id).map((c) => c.id);
    } else {
      if (!currentUser.client_id) {
        return Response.json({ error: 'Access denied — tenant membership required' }, { status: 403 });
      }
      allowedClientIds = [currentUser.client_id];
    }
    const isAllowed = (id: string) => !allowedClientIds || allowedClientIds.includes(id);

    const targetClientIds = clientIdsOf(targetUser);
    const inScope = isAllowed(targetUser.client_id) || targetClientIds.some(isAllowed);
    if (!inScope) {
      return Response.json({ error: 'Access denied - User not in your organization' }, { status: 403 });
    }

    // 1. Name — the one editable identity field.
    let fullName = targetUser.full_name || '';
    if (typeof body.full_name === 'string') {
      const next = body.full_name.trim();
      if (!next) return Response.json({ error: 'Full name cannot be empty' }, { status: 400 });
      if (next !== fullName) {
        await base44.asServiceRole.entities.User.update(userId, { full_name: next });
        fullName = next;
      }
    }

    // 2. Client memberships, kept as a list; the primary stays the one the rest
    // of the app already reads, so single-client behaviour is unchanged.
    let savedClientIds = targetClientIds;
    if (Array.isArray(body.client_ids)) {
      const requested = body.client_ids.filter((id) => typeof id === 'string' && id);
      savedClientIds = [...new Set(requested)].filter((id) => allClients.some((c) => c.id === id) && isAllowed(id));

      const primary = savedClientIds.includes(targetUser.client_id)
        ? targetUser.client_id
        : (savedClientIds[0] || null);

      const data = { ...(targetUser.data || {}) };
      if (savedClientIds.length) data.client_ids = savedClientIds;
      else delete data.client_ids;

      await base44.asServiceRole.entities.User.update(userId, { client_ids: savedClientIds, data });
      await setUserClient(base44, userId, primary);
    }

    // 3. Customer assignments — one row per customer, carrying the optional
    // email this person uses there.
    if (Array.isArray(body.customer_assignments)) {
      const incoming = body.customer_assignments
        .filter((a) => a && typeof a.customer_account_id === 'string' && a.customer_account_id)
        .map((a) => ({
          client_id: a.client_id,
          customer_account_id: a.customer_account_id,
          customer_account_name: a.customer_name || '',
          assignment_email: (a.email || '').trim().toLowerCase(),
        }))
        .filter((a) => a.client_id && isAllowed(a.client_id));

      const existing = await base44.asServiceRole.entities.EmployeeAssignment.filter({
        employee_email: targetUser.email,
        employee_type: 'app_user',
      });
      const byCustomer = new Map(existing.map((r) => [r.customer_account_id, r]));
      const keep = new Set(incoming.map((a) => a.customer_account_id));

      const removed = existing.filter((r) => !keep.has(r.customer_account_id)).map((r) => r.id);
      if (removed.length) {
        await base44.asServiceRole.entities.EmployeeAssignment.deleteMany({ id: { $in: removed } });
      }

      const toCreate = [];
      const toUpdate = [];
      for (const a of incoming) {
        const row = byCustomer.get(a.customer_account_id);
        const payload = {
          client_id: a.client_id,
          employee_email: targetUser.email,
          employee_name: fullName,
          employee_type: 'app_user',
          customer_account_id: a.customer_account_id,
          customer_account_name: a.customer_account_name,
          assignment_email: a.assignment_email,
          is_active: true,
        };
        if (row) {
          if (
            row.client_id !== payload.client_id ||
            row.assignment_email !== payload.assignment_email ||
            row.customer_account_name !== payload.customer_account_name ||
            row.employee_name !== payload.employee_name ||
            row.is_active !== true
          ) {
            toUpdate.push({ id: row.id, ...payload });
          }
        } else {
          toCreate.push(payload);
        }
      }
      if (toCreate.length) await base44.asServiceRole.entities.EmployeeAssignment.bulkCreate(toCreate);
      if (toUpdate.length) await base44.asServiceRole.entities.EmployeeAssignment.bulkUpdate(toUpdate);
    }

    await base44.asServiceRole.entities.ActivityLog.create({
      timestamp: new Date().toISOString(),
      initiator_user_email: currentUser.email,
      action_type: 'USER_ROLE_CHANGE',
      target_user_email: targetUser.email,
      client_id: currentUser.client_id || targetUser.client_id || 'platform',
      metadata: {
        updated_by: currentUser.full_name,
        full_name: fullName,
        client_ids: savedClientIds,
        customer_assignments: (body.customer_assignments || []).length,
      },
    });

    return Response.json({ success: true, client_ids: savedClientIds, full_name: fullName });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}
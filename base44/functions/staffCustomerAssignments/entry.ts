import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { syncEmployeeAssignments } from '../../shared/employeeAssignmentSync.ts';

const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Admin Level 1', 'Admin Level 2'];

/**
 * Saves the customer accounts a frontline staff member (ICRoster) works on,
 * each with the email they use at that customer. Staff are roster records, not
 * app users, so nothing here touches a User record.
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
    const rosterId = body.roster_id;
    if (!rosterId) return Response.json({ error: 'roster_id is required' }, { status: 400 });

    const found = await base44.asServiceRole.entities.ICRoster.filter({ id: rosterId });
    const roster = Array.isArray(found) ? found[0] : found?.items?.[0];
    if (!roster) return Response.json({ error: 'Staff member not found' }, { status: 404 });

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

    if (!isAllowed(roster.client_id)) {
      return Response.json({ error: 'Access denied - Staff member not in your organization' }, { status: 403 });
    }

    const result = await syncEmployeeAssignments(base44, {
      employeeEmail: roster.email,
      employeeName: roster.name || '',
      employeeType: 'ic_roster',
      icRosterId: roster.id,
      incoming: body.customer_assignments || [],
      isAllowed,
    });

    return Response.json({ success: true, ...result });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}
/**
 * teamsAccessCheck — may this person manage their organisation's Teams connection?
 *
 * The grant is a list of verified work emails held on the tenant's own config
 * record, not a field on the person. That way it cannot be written from the
 * person's own session, and it is automatically scoped to the one tenant it
 * sits on. The Platform Administrator always passes.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolveActiveClient } from '../../shared/tenantContext.ts';

function rows(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (roleOf(user) === 'Platform Admin') {
      return Response.json({ canManage: true, isPlatformAdmin: true, client: null });
    }

    const ctx = await resolveActiveClient(base44, user, null);
    if (!ctx.client_id) {
      return Response.json({ canManage: false, isPlatformAdmin: false, client: null });
    }

    const config =
      rows(
        await base44.asServiceRole.entities.TeamsTenantConfig
          .filter({ client_id: ctx.client_id })
          .catch(() => [])
      )[0] || null;

    const listed = (config?.integration_manager_emails || [])
      .map((e: any) => String(e).toLowerCase())
      .includes(String(user.email || '').toLowerCase());

    return Response.json({
      canManage: listed,
      isPlatformAdmin: false,
      client: { id: ctx.client_id, name: ctx.client?.name || null },
    });
  } catch (error: any) {
    console.error('teamsAccessCheck error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
}
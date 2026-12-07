/**
 * teamsAccessCheck — may this person open the Atreus in Teams console?
 *
 * The console is the Platform Administrator's alone. This used to also admit a
 * person a tenant named on its own config record; that grant is retired, so the
 * answer is now decided by the role and nothing else.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const isPlatformAdmin = roleOf(user) === 'Platform Admin';
    return Response.json({
      canManage: isPlatformAdmin,
      isPlatformAdmin,
      client: null,
    });
  } catch (error: any) {
    console.error('teamsAccessCheck error:', error);
    return Response.json({ error: error?.message || 'Unexpected error' }, { status: 500 });
  }
}
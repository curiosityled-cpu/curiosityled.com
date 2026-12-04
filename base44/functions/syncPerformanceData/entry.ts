import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { secrets } from 'base44:runtime';
import { processPerformanceRows, ParsedRow } from '../../shared/performanceImport.ts';
import { constantTimeEqual, isInternalCall } from '../../shared/urlValidation.ts';
import { resolveActiveClient, canActOnClient } from '../../shared/tenantContext.ts';
import { sha256Hex } from '../../shared/externalSync.ts';

const ADMIN_ROLES = [
  'Admin Level 1',
  'Admin Level 2',
  'Super Administrator',
  'Partner Business Administrator',
  'Platform Admin'
];

/**
 * API endpoint for external HRIS systems to push performance data.
 *
 * Authentication: a tenant-scoped ProvisioningApiKey (Bearer token or x-api-key
 * header), a verified internal automation call, or a signed-in administrator.
 *
 * The tenant is never taken from the request body on its own: it comes from the
 * key, from the caller's resolved tenant, or from an internal automation. A
 * client_id that disagrees with the authorised tenant is refused, so one
 * tenant's integration cannot write into another tenant.
 *
 * Payload:
 *   {
 *     client_id?: string,        // optional; must match the authorised tenant
 *     employees: [{ employee_email, employee_name, manager_email, department, job_title, goal_title, goal_target, goal_actual, kpi_name, kpi_value, review_cycle, rating, review_date }]
 *   }
 *
 * Returns: { success: boolean, summary: ImportResult }
 */
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();

    // ── Authorise ──
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    const keyCandidate = req.headers.get("x-api-key") || body.api_key || bearerToken || "";
    const expectedKey = secrets.get("PERFORMANCE_SYNC_API_KEY");
    const legacySharedKey = !!expectedKey && constantTimeEqual(keyCandidate, expectedKey);
    const internal = isInternalCall(req);

    // The app-wide sync key cannot say which tenant a caller belongs to, so it is
    // not accepted from outside: the tenant comes FROM a tenant-scoped key
    // (ProvisioningApiKey, stored hashed). Internal automations may still name a
    // client directly.
    const keyHash = keyCandidate ? await sha256Hex(keyCandidate) : '';
    const keyRows = keyHash
      ? await base44.asServiceRole.entities.ProvisioningApiKey
          .filter({ key_hash: keyHash }, { limit: 5 })
          .catch(() => [])
      : [];
    const tenantKey = (Array.isArray(keyRows) ? keyRows : keyRows?.items || []).find(
      (row: any) =>
        row?.client_id &&
        (row.status || 'ACTIVE') === 'ACTIVE' &&
        (!row.expires_at || new Date(row.expires_at).getTime() > Date.now())
    );
    const tenantKeyClientId = tenantKey?.client_id || null;

    let clientId: string | null = tenantKeyClientId;
    let authorized = internal || !!tenantKeyClientId;

    if (tenantKeyClientId && body.client_id && body.client_id !== tenantKeyClientId) {
      return Response.json({ error: 'Forbidden — client is outside this key' }, { status: 403 });
    }
    if (legacySharedKey && !internal && !tenantKeyClientId) {
      return Response.json(
        {
          error:
            'A tenant-scoped API key is required. The shared sync key cannot select an organization.'
        },
        { status: 403 }
      );
    }

    if (!authorized) {
      const caller = await base44.auth.me().catch(() => null);
      if (caller && (caller.role === 'admin' || ADMIN_ROLES.includes(caller.app_role))) {
        const tenant = await resolveActiveClient(base44, caller, body.client_id);
        if (
          tenant.requested_client_rejected ||
          !tenant.client_id ||
          !canActOnClient(tenant, tenant.client_id)
        ) {
          return Response.json({ error: 'Forbidden — client is outside your scope' }, { status: 403 });
        }
        clientId = tenant.client_id;
        authorized = true;
      }
    }

    if (!authorized) {
      return Response.json(
        { error: 'Unauthorized: a tenant-scoped API key or admin session is required' },
        { status: 401 }
      );
    }

    // Only an internal automation may name its client; everything else resolved above.
    if (!clientId) clientId = body.client_id || null;
    if (!clientId) {
      return Response.json({ error: "client_id is required" }, { status: 400 });
    }

    const employees: ParsedRow[] = body.employees || body.rows || [];
    if (employees.length === 0) {
      return Response.json({ error: "No employee data provided" }, { status: 400 });
    }

    // Use service role since this is an API-authenticated call (no user session)
    const result = await processPerformanceRows(base44, employees, clientId, "api_sync", false);

    return Response.json({
      success: result.errors.length === 0,
      summary: result,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
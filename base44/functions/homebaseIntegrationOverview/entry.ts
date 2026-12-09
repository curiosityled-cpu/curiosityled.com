/**
 * homebaseIntegrationOverview — the read model behind the Homebase console.
 *
 * One call returns this client's connection state, what the catalogue says the
 * integration is, reporting counts and the last few sync runs. It never returns
 * the credential: only the last four characters, so an administrator can tell
 * which key is stored.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { resolveActiveClient } from "../../shared/tenantContext.ts";
import {
  findConnection,
  isTenantAdmin,
  readAppRole,
  rowsOf,
} from "../../shared/tenantCredentials.ts";
import { HOMEBASE_DEFAULTS, isoDaysAgo } from "../../shared/homebaseApi.ts";

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((error: any) => (error?.status === 401 ? null : Promise.reject(error)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const isPlatformAdmin = roleOf(user) === "Platform Admin";

    const ctx = await resolveActiveClient(
      base44,
      user,
      isPlatformAdmin ? body?.client_id || null : null
    );
    if (!ctx.client_id) {
      return Response.json(
        { error: ctx.blocked_reason || "TENANT_NOT_ASSIGNED" },
        { status: 403 }
      );
    }

    if (!isTenantAdmin(user)) {
      return Response.json(
        {
          error: "FORBIDDEN",
          message: "Only an administrator of this client can manage its integrations.",
        },
        { status: 403 }
      );
    }

    const clientId = ctx.client_id;
    const service = base44.asServiceRole;

    const connection = await findConnection(base44, clientId, "homebase");

    const since = isoDaysAgo(29);
    const [employees, activeEmployees, laborRows, aggregate, runs] = await Promise.all([
      service.entities.HomebaseEmployee.count({ client_id: clientId }).catch(() => 0),
      service.entities.HomebaseEmployee
        .count({ client_id: clientId, status: "active" })
        .catch(() => 0),
      service.entities.HomebaseLaborRecord.count({ client_id: clientId }).catch(() => 0),
      service.entities.HomebaseLaborRecord
        .aggregate({
          query: { client_id: clientId, work_date: { $gte: since } },
          groupBy: "employee_external_id",
          sum: ["total_hours"],
        })
        .catch(() => null),
      service.entities.TenantIntegrationSyncRun
        .filter(
          { client_id: clientId, integration_key: "homebase" },
          { sort: "-started_at", limit: 10 }
        )
        .catch(() => []),
    ]);

    const aggregateRows = Array.isArray(aggregate?.rows) ? aggregate.rows : [];
    const hours30d = aggregateRows.reduce(
      (total: number, row: any) => total + Number(row.sum_total_hours || 0),
      0
    );

    return Response.json({
      client: { id: ctx.client_id, name: ctx.client?.name || null },
      canManage: true,
      role: readAppRole(user),
      connection: connection
        ? {
            id: connection.id,
            status: connection.status || "connected",
            credential_hint: connection.credential_hint || "",
            credential_updated_at: connection.credential_updated_at || null,
            credential_updated_by: connection.credential_updated_by || null,
            locations: connection.config?.locations || [],
            api_base_url: connection.config?.api_base_url || HOMEBASE_DEFAULTS.api_base_url,
            auth_style: connection.config?.auth_style || HOMEBASE_DEFAULTS.auth_style,
            paths: { ...HOMEBASE_DEFAULTS.paths, ...(connection.config?.paths || {}) },
            sync_enabled: !!connection.sync_enabled,
            sync_cadence: connection.sync_cadence || "daily",
            sync_lookback_days: connection.sync_lookback_days || 30,
            last_sync_at: connection.last_sync_at || null,
            last_sync_status: connection.last_sync_status || "never",
            last_sync_error: connection.last_sync_error || null,
            last_sync_summary: connection.last_sync_summary || null,
          }
        : null,
      stats: {
        employees,
        active_employees: activeEmployees,
        labor_records: laborRows,
        hours_30d: Math.round(hours30d * 100) / 100,
      },
      runs: rowsOf(runs).map((run: any) => ({
        id: run.id,
        trigger: run.trigger,
        status: run.status,
        started_at: run.started_at || run.created_date,
        finished_at: run.finished_at || null,
        records_read: run.records_read || 0,
        records_written: run.records_written || 0,
        records_skipped: run.records_skipped || 0,
        error: run.error || null,
        triggered_by_email: run.triggered_by_email || null,
      })),
      defaults: HOMEBASE_DEFAULTS,
    });
  } catch (error: any) {
    console.error("homebaseIntegrationOverview error:", error?.message);
    return Response.json({ error: error?.message || "Unexpected error" }, { status: 500 });
  }
}
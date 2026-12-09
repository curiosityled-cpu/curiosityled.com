/**
 * homebaseData — the reporting read for one client's imported Homebase data.
 *
 * The tenant is resolved from the authenticated user and every query filters on
 * that `client_id`, so one client's roster and labor can never be read through
 * another client's session. Nothing here writes.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { resolveActiveClient } from "../../shared/tenantContext.ts";
import { isTenantAdmin, rowsOf } from "../../shared/tenantCredentials.ts";
import { isoDaysAgo } from "../../shared/homebaseApi.ts";

const PAGE_SIZE = 50;

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
        { error: "FORBIDDEN", message: "Only an administrator of this client can read this data." },
        { status: 403 }
      );
    }

    const clientId = ctx.client_id;
    const service = base44.asServiceRole;
    const scope = body?.scope === "labor" ? "labor" : "roster";
    const options: any = { sort: "-work_date", limit: PAGE_SIZE };
    if (body?.cursor) options.cursor = body.cursor;

    if (scope === "roster") {
      const search = String(body?.search || "").trim();
      const baseQuery: any = { client_id: clientId };
      if (body?.status === "active" || body?.status === "inactive") {
        baseQuery.status = body.status;
      }

      let query = { ...baseQuery };
      if (search) query.full_name = { $regex: escapeRegex(search) };

      let page;
      try {
        page = await service.entities.HomebaseEmployee.filter(query, {
          ...options,
          sort: "full_name",
        });
      } catch {
        // A search the store cannot run server-side must not fail the screen:
        // fall back to the unfiltered page for this client.
        query = baseQuery;
        page = await service.entities.HomebaseEmployee.filter(query, {
          ...options,
          sort: "full_name",
        });
      }

      const items = rowsOf(page);
      const total = await service.entities.HomebaseEmployee.count(baseQuery).catch(() => items.length);

      return Response.json({
        items,
        total,
        next_cursor: page?.next_cursor || null,
        has_more: !!page?.has_more,
      });
    }

    const from = String(body?.from || isoDaysAgo(29)).slice(0, 10);
    const to = String(body?.to || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const query: any = { client_id: clientId, work_date: { $gte: from, $lte: to } };
    if (body?.location_uuid) query.location_uuid = String(body.location_uuid);

    const [page, aggregate, total] = await Promise.all([
      service.entities.HomebaseLaborRecord.filter(query, options),
      service.entities.HomebaseLaborRecord
        .aggregate({
          query,
          groupBy: "employee_external_id",
          sum: ["total_hours", "regular_hours", "overtime_hours"],
        })
        .catch(() => null),
      service.entities.HomebaseLaborRecord.count(query).catch(() => 0),
    ]);

    const aggregateRows = Array.isArray(aggregate?.rows) ? aggregate.rows : [];
    const summary = {
      employees: aggregateRows.length,
      total_hours:
        Math.round(
          aggregateRows.reduce((sum: number, row: any) => sum + Number(row.sum_total_hours || 0), 0) * 100
        ) / 100,
      regular_hours:
        Math.round(
          aggregateRows.reduce((sum: number, row: any) => sum + Number(row.sum_regular_hours || 0), 0) * 100
        ) / 100,
      overtime_hours:
        Math.round(
          aggregateRows.reduce((sum: number, row: any) => sum + Number(row.sum_overtime_hours || 0), 0) * 100
        ) / 100,
    };

    return Response.json({
      items: rowsOf(page),
      total,
      summary,
      next_cursor: page?.next_cursor || null,
      has_more: !!page?.has_more,
    });
  } catch (error: any) {
    console.error("homebaseData error:", error?.message);
    return Response.json({ error: error?.message || "Unexpected error" }, { status: 500 });
  }
}
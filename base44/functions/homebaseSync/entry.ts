/**
 * homebaseSync — the recurring side of the Homebase integration.
 *
 * Called by the schedule with `{ mode: "scheduled" }`, it walks every client
 * whose schedule is on and whose cadence is due, syncing each one with its own
 * decrypted key and writing only that client's rows. Called by an administrator
 * without that flag, it syncs the client they are working in.
 *
 * The scheduled path authenticates like any workflow-called function: the
 * caller must be a signed-in app admin. A tenant administrator cannot trigger a
 * cross-client run, and no shared secret is involved.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { resolveActiveClient } from "../../shared/tenantContext.ts";
import { isTenantAdmin, rowsOf } from "../../shared/tenantCredentials.ts";
import { isSyncDue, runHomebaseSync } from "../../shared/homebaseSync.ts";

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const user = await base44.auth
      .me()
      .catch((error: any) => (error?.status === 401 ? null : Promise.reject(error)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // ── Scheduled: every client that is due, each with its own key ────────────
    if (body?.mode === "scheduled") {
      if (user.role !== "admin") {
        return Response.json(
          { error: "FORBIDDEN", message: "Only an app administrator can run the scheduled sync." },
          { status: 403 }
        );
      }

      const connections = rowsOf(
        await base44.asServiceRole.entities.TenantIntegrationConnection.filter(
          { integration_key: "homebase", sync_enabled: true },
          { limit: 200 }
        )
      ).filter((connection: any) => connection.credential_ciphertext);

      const results: any[] = [];
      for (const connection of connections) {
        if (!isSyncDue(connection)) {
          results.push({ client_id: connection.client_id, status: "skipped" });
          continue;
        }
        try {
          const run = await runHomebaseSync(base44, { connection, trigger: "scheduled" });
          results.push({
            client_id: connection.client_id,
            status: run.status,
            records_written: run.records_written,
          });
        } catch (error: any) {
          results.push({
            client_id: connection.client_id,
            status: "failed",
            error: String(error?.message || error).slice(0, 200),
          });
        }
      }

      return Response.json({
        ok: true,
        tenants: connections.length,
        synced: results.filter((row) => row.status === "success" || row.status === "partial").length,
        results,
      });
    }

    // ── Manual: the client the administrator is working in ────────────────────
    if (!isTenantAdmin(user)) {
      return Response.json(
        { error: "FORBIDDEN", message: "Only an administrator of this client can run a sync." },
        { status: 403 }
      );
    }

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

    const connection = rowsOf(
      await base44.asServiceRole.entities.TenantIntegrationConnection.filter(
        { client_id: ctx.client_id, integration_key: "homebase" },
        { limit: 1 }
      )
    )[0];

    if (!connection) {
      return Response.json(
        { error: "NOT_CONNECTED", message: "Homebase is not connected for this client yet." },
        { status: 404 }
      );
    }

    const run = await runHomebaseSync(base44, {
      connection,
      trigger: "manual",
      actorEmail: user.email,
    });

    return Response.json({ ok: run.status !== "failed", run });
  } catch (error: any) {
    console.error("homebaseSync error:", error?.message);
    return Response.json({ error: error?.message || "Unexpected error" }, { status: 500 });
  }
}
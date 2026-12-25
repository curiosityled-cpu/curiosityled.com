/**
 * homebaseConnectionCommand — every change to one client's Homebase connection.
 *
 * The tenant is resolved from the authenticated user, never from the request,
 * and the caller must be an administrator of that client. A credential is
 * encrypted before it is stored and is never returned.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { resolveActiveClient } from "../../shared/tenantContext.ts";
import {
  connectionCredential,
  credentialHint,
  encryptSecret,
  findConnection,
  isTenantAdmin,
  safeMessage,
} from "../../shared/tenantCredentials.ts";
import {
  HOMEBASE_DEFAULTS,
  homebaseGet,
  isHomebaseUrl,
  resolveUrl,
  rowsFrom,
  safePaths,
  text,
} from "../../shared/homebaseApi.ts";
import { runHomebaseSync } from "../../shared/homebaseSync.ts";

const INTEGRATION_KEY = "homebase";

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

function cleanLocations(input: any) {
  if (!Array.isArray(input)) return null;
  return input
    .map((row: any) => ({ uuid: text(row?.uuid), name: text(row?.name) }))
    .filter((row: any) => row.uuid);
}

/** Ask Homebase whether this key is accepted, without writing anything. */
async function probeKey(
  apiKey: string,
  baseUrl: string,
  paths: any,
  locations: any[],
  authStyle?: string
) {
  const locationsUrl = resolveUrl(baseUrl, paths.locations);
  try {
    const payload = await homebaseGet({ apiKey, url: locationsUrl, authStyle });
    const rows = rowsFrom(payload, ["locations", "data", "results", "items"]);
    return { ok: true, locations: rows.length, path: "locations" };
  } catch (error: any) {
    if (error?.status === 401 || error?.status === 403) throw error;
    if (locations.length) {
      const employeeUrl = resolveUrl(baseUrl, paths.employees, locations[0].uuid);
      const payload = await homebaseGet({ apiKey, url: employeeUrl, authStyle });
      return {
        ok: true,
        locations: 0,
        path: "employees",
        sample: rowsFrom(payload, ["employees", "data", "results", "items"]).length,
      };
    }
    throw error;
  }
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((error: any) => (error?.status === 401 ? null : Promise.reject(error)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = text(body.action);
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
    const existing = await findConnection(base44, clientId, INTEGRATION_KEY);

    // ── Save or replace the credential and locations ──────────────────────────
    if (action === "save_connection") {
      const apiKey = text(body.api_key);
      const locations = cleanLocations(body.locations);
      const nextLocations = locations || existing?.config?.locations || [];

      if (!existing && !apiKey) {
        return Response.json(
          { error: "MISSING_KEY", message: "Enter the client's Homebase API key." },
          { status: 400 }
        );
      }
      if (apiKey && apiKey.length < 8) {
        return Response.json(
          { error: "INVALID_KEY", message: "That does not look like a Homebase API key." },
          { status: 400 }
        );
      }
      if (!nextLocations.length) {
        return Response.json(
          { error: "MISSING_LOCATIONS", message: "Add at least one Homebase location UUID." },
          { status: 400 }
        );
      }

      const storedBaseUrl =
        text(existing?.config?.api_base_url) || HOMEBASE_DEFAULTS.api_base_url;
      const baseUrl =
        text(body.api_base_url) || storedBaseUrl || HOMEBASE_DEFAULTS.api_base_url;

      // The address is caller-supplied: keep it on Homebase's official API host,
      // and require the key again whenever it changes, so a saved credential can
      // never be redirected to another server.
      if (!isHomebaseUrl(baseUrl)) {
        return Response.json(
          {
            error: "INVALID_BASE_URL",
            message:
              "The Homebase API address must be the official address, https://api.joinhomebase.com.",
          },
          { status: 400 }
        );
      }
      if (!apiKey && baseUrl !== storedBaseUrl) {
        return Response.json(
          {
            error: "KEY_REQUIRED",
            message: "Re-enter the Homebase API key when the API address changes.",
          },
          { status: 400 }
        );
      }

      const authStyle =
        text(body.auth_style) ||
        text(existing?.config?.auth_style) ||
        HOMEBASE_DEFAULTS.auth_style;
      // Security: a stored path decides where the credential is sent, so only a
      // real path on Homebase's own host is kept — an absolute or
      // protocol-relative address is dropped before it is ever stored.
      const paths = {
        ...HOMEBASE_DEFAULTS.paths,
        ...safePaths(existing?.config?.paths),
        ...safePaths(body.paths),
      };

      let warning: string | null = null;
      if (apiKey) {
        try {
          await probeKey(apiKey, baseUrl, paths, nextLocations, authStyle);
        } catch (error: any) {
          if (error?.status === 401 || error?.status === 403) {
            return Response.json(
              {
                error: "KEY_REJECTED",
                message:
                  "Homebase rejected that key. Check that it is the read-only API key for this account, then try again.",
              },
              { status: 400 }
            );
          }
          // A wrong path is a configuration problem, not a bad key: keep the key
          // and tell the administrator exactly what Homebase answered.
          warning = `Saved, but the connection check did not pass yet: ${safeMessage(error)}`;
        }
      }

      const payload: any = {
        client_id: clientId,
        integration_key: INTEGRATION_KEY,
        integration_name: "Homebase",
        config: { locations: nextLocations, api_base_url: baseUrl, auth_style: authStyle, paths },
        status: warning ? "needs_attention" : "connected",
      };

      if (apiKey) {
        const encrypted = await encryptSecret(apiKey);
        payload.credential_ciphertext = encrypted.ciphertext;
        payload.credential_iv = encrypted.iv;
        payload.credential_hint = credentialHint(apiKey);
        payload.credential_updated_at = new Date().toISOString();
        payload.credential_updated_by = user.email;
      }

      let connection;
      if (existing) {
        connection =
          (await service.entities.TenantIntegrationConnection.update(existing.id, payload)) ||
          { ...existing, ...payload };
      } else {
        connection = await service.entities.TenantIntegrationConnection.create({
          ...payload,
          sync_enabled: false,
          sync_cadence: "daily",
          sync_lookback_days: 30,
          last_sync_status: "never",
        });
      }

      // A first sync runs straight away so the administrator sees real data,
      // unless the connection check already told us the paths are wrong.
      let run = null;
      if (apiKey && !warning) {
        run = await runHomebaseSync(base44, {
          connection: { ...connection, ...payload },
          trigger: "manual",
          actorEmail: user.email,
        });
      }

      return Response.json({ ok: true, warning, run });
    }

    if (!existing) {
      return Response.json(
        { error: "NOT_CONNECTED", message: "Homebase is not connected for this client yet." },
        { status: 404 }
      );
    }

    // ── Schedule ─────────────────────────────────────────────────────────────
    if (action === "update_schedule") {
      const cadence = text(body.sync_cadence) === "weekly" ? "weekly" : "daily";
      const lookback = Math.min(90, Math.max(1, Number(body.sync_lookback_days) || 30));
      await service.entities.TenantIntegrationConnection.update(existing.id, {
        sync_enabled: !!body.sync_enabled,
        sync_cadence: cadence,
        sync_lookback_days: lookback,
      });
      return Response.json({ ok: true });
    }

    // ── Test ─────────────────────────────────────────────────────────────────
    if (action === "test") {
      const startedAt = new Date().toISOString();
      const run = await service.entities.TenantIntegrationSyncRun.create({
        client_id: clientId,
        integration_key: INTEGRATION_KEY,
        trigger: "test",
        status: "running",
        started_at: startedAt,
        triggered_by_email: user.email,
      });

      try {
        const apiKey = await connectionCredential(existing);
        const config = existing.config || {};
        const paths = { ...HOMEBASE_DEFAULTS.paths, ...(config.paths || {}) };
        const baseUrl = text(config.api_base_url) || HOMEBASE_DEFAULTS.api_base_url;
        const locations = Array.isArray(config.locations) ? config.locations : [];
        const result = await probeKey(
          apiKey,
          baseUrl,
          paths,
          locations,
          text(config.auth_style) || HOMEBASE_DEFAULTS.auth_style
        );

        await service.entities.TenantIntegrationSyncRun
          .update(run.id, {
            status: "success",
            finished_at: new Date().toISOString(),
            records_read: result.locations || result.sample || 0,
          })
          .catch(() => {});
        await service.entities.TenantIntegrationConnection
          .update(existing.id, { status: "connected", last_sync_error: null })
          .catch(() => {});

        return Response.json({
          ok: true,
          message:
            result.path === "locations"
              ? `Homebase accepted the key. ${result.locations} location(s) visible to it.`
              : `Homebase accepted the key. ${result.sample || 0} roster record(s) visible at the first location.`,
        });
      } catch (error: any) {
        const message = safeMessage(error);
        await service.entities.TenantIntegrationSyncRun
          .update(run.id, {
            status: "failed",
            finished_at: new Date().toISOString(),
            error: message,
          })
          .catch(() => {});
        await service.entities.TenantIntegrationConnection
          .update(existing.id, { status: "needs_attention", last_sync_error: message })
          .catch(() => {});
        return Response.json({ error: "TEST_FAILED", message }, { status: 400 });
      }
    }

    // ── Manual sync ──────────────────────────────────────────────────────────
    if (action === "sync_now") {
      const run = await runHomebaseSync(base44, {
        connection: existing,
        trigger: "manual",
        actorEmail: user.email,
      });
      return Response.json({ ok: run.status !== "failed", run });
    }

    // ── Disconnect ───────────────────────────────────────────────────────────
    if (action === "disconnect") {
      await service.entities.TenantIntegrationConnection.delete(existing.id);
      return Response.json({ ok: true });
    }

    return Response.json(
      { error: "UNKNOWN_ACTION", message: "That action is not supported." },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("homebaseConnectionCommand error:", error?.message);
    return Response.json({ error: error?.message || "Unexpected error" }, { status: 500 });
  }
}
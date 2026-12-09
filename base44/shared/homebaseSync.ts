/**
 * The Homebase sync engine.
 *
 * One client at a time, always with that client's own decrypted key, always
 * writing rows stamped with that client's `client_id`. Nothing here takes a
 * tenant from request input: the caller resolves it and passes it in.
 *
 * Re-syncing is safe. Roster rows are keyed on (client_id, Homebase employee
 * id) and labor rows on (client_id, employee + day + location), so a repeated
 * run updates the same records instead of duplicating them.
 */
import {
  HOMEBASE_DEFAULTS,
  homebaseGet,
  isoDaysAgo,
  normalizeEmployee,
  normalizeTimecard,
  number,
  resolveUrl,
  rowsFrom,
  text,
} from "./homebaseApi.ts";
import { connectionCredential, safeMessage } from "./tenantCredentials.ts";

const MAX_EMPLOYEES = 2000;
const MAX_LABOR_ROWS = 5000;
const BULK_CHUNK = 300;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function rowsOf(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function clamp(value: any, min: number, max: number, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function configOf(connection: any) {
  const config = connection?.config || {};
  return {
    api_base_url: text(config.api_base_url) || HOMEBASE_DEFAULTS.api_base_url,
    auth_style: text(config.auth_style) || HOMEBASE_DEFAULTS.auth_style,
    paths: { ...HOMEBASE_DEFAULTS.paths, ...(config.paths || {}) },
    locations: Array.isArray(config.locations)
      ? config.locations.filter((location: any) => text(location?.uuid))
      : [],
  };
}

async function upsert(
  base44: any,
  entityName: string,
  clientId: string,
  rows: any[],
  matchFields: string[]
) {
  if (!rows.length) return { written: 0 };

  const entity = base44.asServiceRole.entities[entityName];
  const existing: any[] = [];

  for (const ids of chunk(rows.map((row) => row.external_id), 150)) {
    const found = await entity
      .filter({ client_id: clientId, external_id: { $in: ids } }, { limit: 400 })
      .catch(() => []);
    existing.push(...rowsOf(found));
  }

  const byExternalId = new Map<string, any>();
  existing.forEach((row) => byExternalId.set(row.external_id, row));

  const creates: any[] = [];
  const updates: any[] = [];

  rows.forEach((row) => {
    const match = byExternalId.get(row.external_id);
    if (match) {
      const payload: any = { id: match.id };
      matchFields.forEach((field) => {
        payload[field] = row[field];
      });
      updates.push(payload);
    } else {
      creates.push({ ...row, client_id: clientId });
    }
  });

  let written = 0;
  for (const batch of chunk(creates, BULK_CHUNK)) {
    if (batch.length) {
      await entity.bulkCreate(batch);
      written += batch.length;
    }
  }
  for (const batch of chunk(updates, BULK_CHUNK)) {
    if (batch.length) {
      await entity.bulkUpdate(batch);
      written += batch.length;
    }
  }

  return { written };
}

/**
 * Run one client's sync. Returns the run outcome; never throws for a provider
 * failure — the failure is recorded on the run and on the connection instead.
 */
export async function runHomebaseSync(
  base44: any,
  { connection, trigger, actorEmail }: { connection: any; trigger: string; actorEmail?: string }
) {
  const clientId = connection.client_id;
  const { api_base_url: baseUrl, auth_style: authStyle, paths, locations } = configOf(connection);
  const lookback = clamp(connection.sync_lookback_days, 1, 90, 30);
  const from = isoDaysAgo(lookback - 1);
  const to = new Date().toISOString().slice(0, 10);
  const startedAt = new Date().toISOString();

  const run = await base44.asServiceRole.entities.TenantIntegrationSyncRun.create({
    client_id: clientId,
    integration_key: "homebase",
    trigger,
    status: "running",
    started_at: startedAt,
    date_range_start: from,
    date_range_end: to,
    triggered_by_email: actorEmail || "",
  });

  const finish = async (patch: any) => {
    await base44.asServiceRole.entities.TenantIntegrationSyncRun
      .update(run.id, { finished_at: new Date().toISOString(), ...patch })
      .catch(() => {});
  };

  if (!locations.length) {
    const message = "No locations are configured for this connection.";
    await finish({ status: "failed", error: message });
    return { status: "failed", error: message, records_read: 0, records_written: 0, run_id: run.id };
  }

  let apiKey: string;
  try {
    apiKey = await connectionCredential(connection);
  } catch (error) {
    const message = "The stored key could not be read. Replace the API key for this client.";
    await finish({ status: "failed", error: message });
    return { status: "failed", error: message, records_read: 0, records_written: 0, run_id: run.id };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const employeeMap = new Map<string, any>();
  const laborMap = new Map<string, any>();
  let recordsRead = 0;
  let skipped = 0;
  let employeesComplete = true;
  const perLocation: any[] = [];

  for (const location of locations) {
    let locationEmployees = 0;
    let locationLabor = 0;

    try {
      const employeeUrl = resolveUrl(baseUrl, paths.employees, location.uuid);
      const payload = await homebaseGet({ apiKey, url: employeeUrl, authStyle });
      const rows = rowsFrom(payload, ["employees", "data", "results", "items"]);
      recordsRead += rows.length;

      rows.forEach((raw: any) => {
        const normalized = normalizeEmployee(raw, location);
        if (!normalized.external_id) {
          skipped += 1;
          return;
        }
        if (employeeMap.size >= MAX_EMPLOYEES) {
          warnings.push(`Roster stopped at ${MAX_EMPLOYEES} people.`);
          return;
        }
        const previous = employeeMap.get(normalized.external_id);
        employeeMap.set(normalized.external_id, {
          ...normalized,
          status: previous?.status === "inactive" ? "inactive" : normalized.status,
        });
        locationEmployees += 1;
      });
    } catch (error: any) {
      employeesComplete = false;
      errors.push(`Roster at ${location.name || location.uuid}: ${safeMessage(error)}`);
    }

    try {
      const timecardUrl = resolveUrl(baseUrl, paths.timecards, location.uuid);
      const payload = await homebaseGet({
        apiKey,
        url: timecardUrl,
        authStyle,
        query: { start_date: from, end_date: to },
      });
      const rows = rowsFrom(payload, ["timecards", "time_cards", "shifts", "data", "results", "items"]);
      recordsRead += rows.length;

      rows.forEach((raw: any) => {
        const normalized = normalizeTimecard(raw, location);
        if (!normalized.employee_external_id || !normalized.work_date) {
          skipped += 1;
          return;
        }
        if (normalized.work_date < from || normalized.work_date > to) return;
        if (laborMap.size >= MAX_LABOR_ROWS) {
          warnings.push(`Labor stopped at ${MAX_LABOR_ROWS} rows.`);
          return;
        }

        const key = `${normalized.employee_external_id}|${normalized.work_date}|${normalized.location_uuid}`;
        const previous = laborMap.get(key);
        if (previous) {
          previous.regular_hours += normalized.regular_hours;
          previous.overtime_hours += normalized.overtime_hours;
          previous.total_hours += normalized.total_hours;
          if (normalized.gross_pay !== undefined) {
            previous.gross_pay = number(previous.gross_pay) + normalized.gross_pay;
          }
          if (!previous.pay_rate && normalized.pay_rate) previous.pay_rate = normalized.pay_rate;
          if (!previous.employee_name && normalized.employee_name) {
            previous.employee_name = normalized.employee_name;
          }
        } else {
          laborMap.set(key, {
            external_id: key,
            employee_external_id: normalized.employee_external_id,
            employee_name: normalized.employee_name || "",
            location_uuid: normalized.location_uuid,
            location_name: normalized.location_name,
            work_date: normalized.work_date,
            regular_hours: normalized.regular_hours,
            overtime_hours: normalized.overtime_hours,
            total_hours: normalized.total_hours,
            position: normalized.position,
            pay_rate: normalized.pay_rate,
            gross_pay: normalized.gross_pay,
          });
        }
        locationLabor += 1;
      });
    } catch (error: any) {
      errors.push(`Time & labor at ${location.name || location.uuid}: ${safeMessage(error)}`);
    }

    perLocation.push({
      location_uuid: location.uuid,
      location_name: location.name || location.uuid,
      employees: locationEmployees,
      timecards: locationLabor,
    });
  }

  // Names on labor rows come from the roster, so a report reads correctly even
  // after the person is renamed in Homebase.
  const syncedAt = new Date().toISOString();
  const employees = [...employeeMap.values()].map((row) => ({ ...row, synced_at: syncedAt }));
  const labor = [...laborMap.values()].map((row) => ({
    ...row,
    employee_name:
      employeeMap.get(row.employee_external_id)?.full_name || row.employee_name || "",
    synced_at: syncedAt,
  }));

  let written = 0;
  try {
    const employeeResult = await upsert(
      base44,
      "HomebaseEmployee",
      clientId,
      employees,
      [
        "first_name",
        "last_name",
        "full_name",
        "email",
        "phone",
        "role_title",
        "employment_type",
        "status",
        "location_uuid",
        "location_name",
        "hire_date",
        "wage_rate",
        "synced_at",
      ]
    );
    written += employeeResult.written;
  } catch (error: any) {
    errors.push(`Saving the roster: ${safeMessage(error)}`);
  }

  try {
    const laborResult = await upsert(
      base44,
      "HomebaseLaborRecord",
      clientId,
      labor,
      [
        "employee_external_id",
        "employee_name",
        "location_uuid",
        "location_name",
        "work_date",
        "regular_hours",
        "overtime_hours",
        "total_hours",
        "pay_rate",
        "gross_pay",
        "position",
        "synced_at",
      ]
    );
    written += laborResult.written;
  } catch (error: any) {
    errors.push(`Saving time & labor: ${safeMessage(error)}`);
  }

  // Someone who has left Homebase stops counting as active — but only when the
  // whole roster came back, so a half-failed sync never mass-deactivates people.
  if (employeesComplete && employeeMap.size > 0 && employeeMap.size <= MAX_EMPLOYEES) {
    try {
      await base44.asServiceRole.entities.HomebaseEmployee.updateMany(
        {
          client_id: clientId,
          status: "active",
          external_id: { $nin: [...employeeMap.keys()] },
        },
        { $set: { status: "inactive" } }
      );
    } catch (error: any) {
      warnings.push(`Roster status refresh: ${safeMessage(error)}`);
    }
  }

  const status =
    errors.length === 0 ? "success" : written > 0 || employees.length || labor.length ? "partial" : "failed";
  const errorText = [...errors, ...warnings].join(" · ").slice(0, 900) || null;
  const summary = {
    locations: perLocation,
    employees: employees.length,
    labor_records: labor.length,
    skipped,
    date_range: { from, to },
  };

  await finish({
    status,
    records_read: recordsRead,
    records_written: written,
    records_skipped: skipped,
    error: errorText,
    summary,
  });

  await base44.asServiceRole.entities.TenantIntegrationConnection
    .update(connection.id, {
      status: status === "failed" ? "needs_attention" : "connected",
      last_sync_at: startedAt,
      last_sync_status: status,
      last_sync_error: errorText,
      last_sync_summary: summary,
    })
    .catch(() => {});

  return {
    status,
    error: errorText,
    records_read: recordsRead,
    records_written: written,
    records_skipped: skipped,
    summary,
    run_id: run.id,
  };
}

/**
 * Whether a scheduled run is due for this connection.
 *
 * A failed run is retried within the hour rather than waiting a full cadence,
 * so a key that was briefly rejected does not leave a client a day behind.
 */
export function isSyncDue(connection: any) {
  if (!connection?.last_sync_at) return true;
  const hours = (Date.now() - new Date(connection.last_sync_at).getTime()) / 3600000;
  if (connection.last_sync_status === "failed") return hours >= 1;
  return connection.sync_cadence === "weekly" ? hours >= 156 : hours >= 20;
}
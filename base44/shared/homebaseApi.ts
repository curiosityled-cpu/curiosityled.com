/**
 * Homebase API adapter.
 *
 * Homebase issues a read-only key per account and scopes roster and labor to a
 * location. The exact path set is confirmed with Homebase when a key is issued,
 * so nothing here is assumed silently: the address and paths are stored on the
 * client's own connection and can be corrected from the console without a code
 * change. Payloads are normalised tolerantly, because field naming differs
 * between the reports Homebase returns.
 *
 * Nothing in this file logs, returns or embeds a credential beyond the
 * Authorization header of the request it belongs to.
 */
import { validateExternalUrlResolved } from "./urlValidation.ts";

export const HOMEBASE_DEFAULTS = {
  api_base_url: "https://api.joinhomebase.com",
  // How the key is presented. Confirmed with Homebase when the key is issued;
  // kept on the client's connection so a different style needs no code change.
  auth_style: "bearer",
  paths: {
    locations: "/v1/locations",
    employees: "/v1/{location_uuid}/employees",
    timecards: "/v1/{location_uuid}/timecards",
  },
};

/**
 * Homebase's own API host. The address is stored on a client's own connection,
 * so it is caller-supplied: pinning it here means the tenant credential is only
 * ever sent to Homebase itself, never to an address an administrator typed in.
 */
const HOMEBASE_HOST = "api.joinhomebase.com";

export function isHomebaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === HOMEBASE_HOST
    );
  } catch {
    return false;
  }
}

export const AUTH_STYLES = [
  { value: "bearer", label: "Authorization: Bearer <key>" },
  { value: "header", label: "x-api-key: <key>" },
  { value: "query", label: "?api_key=<key>" },
];

function pick(source: any, keys: string[]) {
  if (!source || typeof source !== "object") return undefined;
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function text(value: any) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

export function number(value: any) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isoDate(value: any) {
  const raw = text(value);
  if (!raw) return "";
  const match = raw.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

/** Rows out of whichever envelope the account returns. */
export function rowsFrom(payload: any, keys: string[]): any[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  const nested = payload.data;
  if (Array.isArray(nested)) return nested;
  if (nested && typeof nested === "object") {
    for (const key of keys) {
      if (Array.isArray(nested[key])) return nested[key];
    }
  }
  return [];
}

/**
 * A stored path chooses where the tenant's credential is sent, so it may only be
 * a path on Homebase's own host: never an absolute URL, never protocol-relative.
 */
export function isRelativeApiPath(value: any): boolean {
  const path = text(value);
  if (!path || path.startsWith("//")) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false;
  return path.startsWith("/");
}

/** Only the path values that really are paths survive; anything else is dropped. */
export function safePaths(input: any): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!input || typeof input !== "object") return clean;
  for (const [key, value] of Object.entries(input)) {
    if (isRelativeApiPath(value)) clean[key] = text(value);
  }
  return clean;
}

export function resolveUrl(baseUrl: string, path: string, locationUuid?: string) {
  const base = text(baseUrl) || HOMEBASE_DEFAULTS.api_base_url;
  const resolvedPath = text(path).replace(
    "{location_uuid}",
    encodeURIComponent(text(locationUuid))
  );
  const prefix = base.replace(/\/+$/, "");
  const suffix = resolvedPath.startsWith("/") ? resolvedPath : `/${resolvedPath}`;
  const resolved = `${prefix}${suffix}`;

  // Belt and braces: a path can never move the request (and the credential) off
  // the pinned Homebase host, however it was stored.
  if (!isHomebaseUrl(resolved)) {
    const error: any = new Error(
      "A Homebase endpoint path must stay on the official Homebase API address."
    );
    error.status = 400;
    throw error;
  }
  return resolved;
}

/**
 * One GET against Homebase. Throws a message an administrator can act on, with
 * the provider's status and a short body, and never the key.
 */
export async function homebaseGet({
  apiKey,
  url,
  query,
  authStyle,
}: {
  apiKey: string;
  url: string;
  query?: Record<string, string | undefined>;
  authStyle?: string;
}) {
  const target = new URL(url);

  // The address comes from a client's own connection, so it is caller-supplied.
  // Pin it to Homebase's official API host so a stored address can never carry
  // the tenant's credential (or the server's request) anywhere else.
  if (!isHomebaseUrl(target.toString())) {
    const error: any = new Error(
      "Homebase requests are limited to the official Homebase API address."
    );
    error.status = 400;
    throw error;
  }

  // Then refuse anything that is not a public http(s) host before the server
  // fetches it (internal services, loopback, cloud metadata).
  const addressCheck = await validateExternalUrlResolved(target.toString());
  if (!addressCheck.valid) {
    const error: any = new Error(
      `That Homebase API address is not allowed: ${addressCheck.error}`
    );
    error.status = 400;
    throw error;
  }

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value) target.searchParams.set(key, value);
  });

  const style = text(authStyle) || HOMEBASE_DEFAULTS.auth_style;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (style === "header") headers["x-api-key"] = apiKey;
  else if (style === "query") target.searchParams.set("api_key", apiKey);
  else headers.Authorization = `Bearer ${apiKey}`;

  const response = await fetch(target.toString(), {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(20000),
  });

  const body = await response.text();

  if (!response.ok) {
    const detail = body ? body.slice(0, 220) : response.statusText;
    const error: any = new Error(
      `Homebase returned ${response.status} for ${target.pathname}. ${detail}`
    );
    error.status = response.status;
    throw error;
  }

  try {
    return JSON.parse(body || "{}");
  } catch {
    return {};
  }
}

export function normalizeEmployee(raw: any, location: any) {
  const externalId = text(pick(raw, ["uuid", "id", "employee_uuid", "employee_id"]));
  const first = text(pick(raw, ["first_name", "firstName", "firstname"]));
  const last = text(pick(raw, ["last_name", "lastName", "lastname"]));
  const fullName =
    text(pick(raw, ["full_name", "display_name", "name"])) ||
    [first, last].filter(Boolean).join(" ");

  const rawStatus = text(pick(raw, ["status", "employment_status", "state"])).toLowerCase();
  const inactive = /inactive|terminated|archived|deleted|former/.test(rawStatus);

  return {
    external_id: externalId,
    first_name: first,
    last_name: last,
    full_name: fullName || externalId,
    email: text(pick(raw, ["email", "email_address", "work_email"])),
    phone: text(pick(raw, ["phone", "phone_number", "mobile", "cell_phone"])),
    role_title: text(pick(raw, ["role", "role_name", "position", "job_title", "title"])),
    employment_type: text(pick(raw, ["employment_type", "employee_type", "type"])),
    status: inactive ? "inactive" : "active",
    location_uuid: text(location?.uuid),
    location_name: text(location?.name),
    hire_date: isoDate(pick(raw, ["hire_date", "start_date", "hired_at", "created_at"])),
    wage_rate: (() => {
      const rate = pick(raw, ["wage_rate", "hourly_rate", "pay_rate", "rate"]);
      return rate === undefined ? undefined : number(rate);
    })(),
  };
}

export function normalizeTimecard(raw: any, location: any) {
  const employeeRef =
    text(pick(raw, ["employee_uuid", "employee_id", "employeeId", "user_id"])) ||
    text(pick(raw.employee || {}, ["uuid", "id"])) ||
    text(pick(raw.user || {}, ["uuid", "id"]));

  const workDate = isoDate(
    pick(raw, [
      "date",
      "work_date",
      "shift_date",
      "clock_in_date",
      "start_date",
      "started_at",
      "start",
    ])
  );

  const regular = number(
    pick(raw, ["regular_hours", "hours_regular", "regular", "straight_time_hours"])
  );
  const overtime = number(
    pick(raw, ["overtime_hours", "hours_overtime", "overtime", "ot_hours"])
  );
  // "Worked" is what Homebase's Timesheets shows for the day: the hours the
  // person was actually present, excluding unpaid breaks.
  const explicitTotal = pick(raw, [
    "worked",
    "total_hours",
    "hours",
    "hours_worked",
    "worked_hours",
    "actual_hours",
    "total_worked",
    "total_worked_hours",
  ]);

  const total =
    explicitTotal === undefined ? regular + overtime : number(explicitTotal);

  // "Team member": the timecard often names the person itself, so a labor row
  // still reads correctly when the roster call for that location failed.
  const nestedEmployee = raw.employee || raw.user || raw.team_member || {};
  const employeeName =
    text(pick(raw, ["employee_name", "team_member_name", "employee_full_name"])) ||
    text(pick(nestedEmployee, ["full_name", "display_name", "name"])) ||
    [
      text(pick(nestedEmployee, ["first_name", "firstName"])),
      text(pick(nestedEmployee, ["last_name", "lastName"])),
    ]
      .filter(Boolean)
      .join(" ");

  const rate = pick(raw, ["pay_rate", "hourly_rate", "rate", "wage_rate"]);
  const gross = pick(raw, ["gross_pay", "total_pay", "gross", "pay"]);

  return {
    employee_external_id: employeeRef,
    employee_name: employeeName,
    work_date: workDate,
    regular_hours: regular || (overtime ? Math.max(0, total - overtime) : total),
    overtime_hours: overtime,
    total_hours: total,
    location_uuid: text(location?.uuid),
    location_name: text(location?.name),
    position: text(pick(raw, ["role", "position", "job_title"])),
    pay_rate: rate === undefined ? undefined : number(rate),
    gross_pay: gross === undefined ? undefined : number(gross),
  };
}

/** Today minus n days, as YYYY-MM-DD. */
export function isoDaysAgo(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
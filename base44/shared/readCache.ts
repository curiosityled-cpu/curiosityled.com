/**
 * A short-lived cache for a read every caller repeats.
 *
 * These reads answer with the same rows for every caller — the snapshot
 * history, the manager trend table, the user directory, the goal list — and
 * each caller then scopes that result to itself. Repeating the read on every
 * visit makes the load grow with traffic while the answer stays the same, so
 * the shared read is held for a minute and reused.
 *
 * Only the read is cached. Access checks, tenant resolution and per-caller
 * scoping still run on every request, so no caller's answer is ever served to
 * another. The returned array is shared: callers must treat it as read-only
 * (filter, map, length) and never sort or push into it in place.
 */

const TTL_MS = 60_000;
const entries = new Map<string, { at: number; rows: any[] }>();

/**
 * Returns the rows for `key`, reading them through `read` only when the held
 * copy is missing or older than a minute. `key` names the read itself, never a
 * caller, so one entry is shared by everyone who needs those rows.
 */
export async function cachedRows(
  key: string,
  read: () => Promise<any>,
): Promise<any[]> {
  const now = Date.now();
  const held = entries.get(key);
  if (held && now - held.at < TTL_MS) return held.rows;

  const result = await read();
  // A read with options answers with a page; its items are the rows.
  const rows = Array.isArray(result) ? result : result?.items || [];
  entries.set(key, { at: now, rows });
  return rows;
}
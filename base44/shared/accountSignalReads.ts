/**
 * accountSignalReads — the shared read primitives behind the Hub's account and
 * team reads.
 *
 * The account summary (getAccountEffectiveness) and the drill-down one level
 * below it (getAccountTeamDrilldown) must agree on what a window is, what a
 * live assignment is, and how a percentage is rounded. Those rules live here
 * once so the two reads can never drift apart and show different numbers for
 * the same account.
 */

/** The date key (YYYY-MM-DD) for N days ago. */
export function dayKey(offsetDays: number): string {
  return new Date(Date.now() - offsetDays * 86400000).toISOString().slice(0, 10);
}

/** Every date key in a trailing window, oldest first — one entry per day. */
export function windowDays(days: number): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) out.push(dayKey(i));
  return out;
}

/** Entity reads answer either an array or a page; both read as rows. */
export function rowsOf(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

/** A share, or null when there is no whole to divide by. */
export function pct(part: number, whole: number): number | null {
  if (!whole) return null;
  return Math.round((part / whole) * 100);
}

/** An assignment counts when it is flagged active and today sits inside its dates. */
export function isLiveAssignment(a: any, today: string): boolean {
  if (!a) return false;
  if (a.is_active === false) return false;
  const from = a.effective_from ? String(a.effective_from).slice(0, 10) : null;
  const to = a.effective_to ? String(a.effective_to).slice(0, 10) : null;
  if (from && from > today) return false;
  if (to && to < today) return false;
  return true;
}

/** Emails, ids and external keys are compared lowercase and trimmed. */
export function lower(value: any): string {
  return String(value || '').trim().toLowerCase();
}
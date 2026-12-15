/**
 * Leadership Intelligence Hub — interpretation settings, resolved once.
 *
 * The Hub reads one record per client and every screen, function and card
 * resolves it through here, so a threshold can never be read two ways in two
 * places. Defaults are deliberately conservative: they are what a client sees
 * before anyone has configured anything, and none of them changes a measured
 * value — they only decide how it is described and when it is withheld.
 */

/** The platform privacy floor. A client may raise this, never lower it. */
export const PRIVACY_FLOOR = 5;

export const LIH_DEFAULTS = {
  me_benchmark_pct: 75,
  me_watch_pct: 65,
  min_assessments_for_briefing: 5,
  minimum_group_size: PRIVACY_FLOOR,
  context_note: "",
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const num = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export type LihConfiguration = {
  me_benchmark_pct: number;
  me_watch_pct: number;
  min_assessments_for_briefing: number;
  minimum_group_size: number;
  context_note: string;
  configured: boolean;
  updated_by_email: string | null;
  updated_at: string | null;
};

/**
 * Turn a stored record into the settings the Hub acts on. A missing record, or
 * a value outside its range, resolves to the default rather than to a number
 * that would quietly widen what the organisation sees.
 */
export function resolveLihConfiguration(row: any): LihConfiguration {
  const benchmark = clamp(
    Math.round(num(row?.me_benchmark_pct, LIH_DEFAULTS.me_benchmark_pct)),
    50,
    100,
  );
  const watch = clamp(
    Math.round(num(row?.me_watch_pct, LIH_DEFAULTS.me_watch_pct)),
    20,
    benchmark - 1,
  );

  return {
    me_benchmark_pct: benchmark,
    me_watch_pct: watch,
    min_assessments_for_briefing: clamp(
      Math.round(num(row?.min_assessments_for_briefing, LIH_DEFAULTS.min_assessments_for_briefing)),
      1,
      50,
    ),
    minimum_group_size: clamp(
      Math.round(num(row?.minimum_group_size, LIH_DEFAULTS.minimum_group_size)),
      PRIVACY_FLOOR,
      50,
    ),
    context_note: typeof row?.context_note === "string" ? row.context_note.slice(0, 1000) : "",
    configured: !!row,
    updated_by_email: row?.updated_by_email || null,
    updated_at: row?.updated_at || null,
  };
}
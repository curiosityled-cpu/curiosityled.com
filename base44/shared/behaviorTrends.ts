/**
 * behaviorTrends — the single definition of how a self-reported series becomes
 * a direction.
 *
 * Two callers depend on it and they must never disagree:
 *   - computeBehaviorTrends, the nightly engine, which derives ManagerTrends
 *     rows from check-in pulses.
 *   - getOrgPulseAggregates, which falls back to the check-ins themselves for
 *     an organisation whose nightly rows do not exist yet.
 *
 * If the threshold moved in one place and not the other, the same organisation
 * would be described as "improving" one day and "stable" the next purely
 * because a different code path answered. Keep it here.
 */
export type TrendDirection = 'improving' | 'declining' | 'stable' | 'insufficient_data';

/**
 * Compares the mean of the first half of a series with the mean of the second
 * half. Fewer than three points cannot describe a direction and return
 * 'insufficient_data' rather than a guess.
 */
export function trendDirection(values: number[]): TrendDirection {
  if (values.length < 3) return 'insufficient_data';
  const first = values.slice(0, Math.ceil(values.length / 2));
  const second = values.slice(Math.floor(values.length / 2));
  const avgFirst = first.reduce((a, b) => a + b, 0) / first.length;
  const avgSecond = second.reduce((a, b) => a + b, 0) / second.length;
  const delta = avgSecond - avgFirst;
  if (delta > 0.4) return 'improving';
  if (delta < -0.4) return 'declining';
  return 'stable';
}

/** Rounded mean of the finite numbers present, or null when there are none. */
export function averageOf(values: number[]): number | null {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  return clean.length
    ? Math.round((clean.reduce((a, b) => a + b, 0) / clean.length) * 10) / 10
    : null;
}

/**
 * A day of sustained load with stalled growth: load reported 4 or more while
 * growth was reported 2 or less. The nightly engine and the on-demand path
 * both count it this way.
 */
export function isLoadGrowthDivergenceDay(loadScore: unknown, growthScore: unknown): boolean {
  return (typeof loadScore === 'number' && loadScore >= 4)
    && (typeof growthScore === 'number' && growthScore <= 2);
}
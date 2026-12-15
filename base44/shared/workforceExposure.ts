/**
 * workforceExposure — the one place a leadership signal becomes a cost.
 *
 * The Hub could say a team was participating less and a new hire was joining
 * more often. Neither is a number an executive can act on. This module turns
 * the same observations into an exposure figure that is explainable line by
 * line, and refuses to invent anything it was not given.
 *
 * Rules this keeps:
 *   - Every driver is optional. A driver with no data is excluded and the
 *     remaining weights are renormalised, so an account with no labour feed is
 *     never silently treated as if it had none of the risk.
 *   - No driver reads a person's answer. Participation is a behaviour; high
 *     load is a group share that only exists once the group is large enough.
 *   - The assumptions are the tenant's, not ours. They are returned with the
 *     figure so a cost can always be traced to the model that produced it.
 */

export const DEFAULT_ASSUMPTIONS = {
  currency: 'USD',
  replacement_cost: 15000,
  baseline_annual_attrition_pct: 30,
  ramp_months: 3,
  productivity_loss_pct: 40,
  contract_attrition_threshold_pct: null as number | null,
};

function num(value: any, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** The tenant's assumptions, with anything unset falling back to a stated default. */
export function resolveAssumptions(row: any) {
  const r = row || {};
  const threshold =
    typeof r.contract_attrition_threshold_pct === 'number'
      ? r.contract_attrition_threshold_pct
      : DEFAULT_ASSUMPTIONS.contract_attrition_threshold_pct;

  return {
    record_id: r.id || null,
    currency: r.currency || DEFAULT_ASSUMPTIONS.currency,
    replacement_cost: num(r.replacement_cost, DEFAULT_ASSUMPTIONS.replacement_cost),
    baseline_annual_attrition_pct: num(
      r.baseline_annual_attrition_pct,
      DEFAULT_ASSUMPTIONS.baseline_annual_attrition_pct,
    ),
    ramp_months: num(r.ramp_months, DEFAULT_ASSUMPTIONS.ramp_months),
    productivity_loss_pct: num(r.productivity_loss_pct, DEFAULT_ASSUMPTIONS.productivity_loss_pct),
    contract_attrition_threshold_pct: threshold,
    configured: !!row,
    updated_at: r.updated_at || null,
    updated_by_email: r.updated_by_email || null,
  };
}

export function bandFor(index: number | null): 'low' | 'elevated' | 'high' | 'unknown' {
  if (index == null) return 'unknown';
  if (index >= 60) return 'high';
  if (index >= 35) return 'elevated';
  return 'low';
}

/**
 * The exposure model.
 *
 * Each driver scores 0 to 1. The index is the weighted average of the drivers
 * that had data, scaled to 100. The projected attrition is the tenant's own
 * baseline moved by how far the index sits from 50, capped so the model can
 * never claim an implausible rate.
 */
export function computeExposure(input: {
  headcount: number;
  participation_pct: number | null;
  prior_participation_pct?: number | null;
  new_hire_share?: number | null;
  high_load_pct?: number | null;
  span?: number | null;
  assumptions: ReturnType<typeof resolveAssumptions>;
  replacement_cost?: number | null;
}) {
  const headcount = Math.max(0, Math.round(num(input.headcount, 0)));
  const a = input.assumptions;
  const drivers: any[] = [];

  if (input.participation_pct != null) {
    const gap = clamp01((60 - input.participation_pct) / 60);
    const prior = input.prior_participation_pct;
    const decline = prior != null && input.participation_pct < prior
      ? clamp01((prior - input.participation_pct) / 40)
      : 0;
    const value = Math.max(gap, decline);
    drivers.push({
      key: 'participation',
      label: 'Check-in participation',
      weight: 35,
      value,
      detail:
        decline > gap
          ? `Down ${prior! - input.participation_pct} pts on the previous fortnight (${input.participation_pct}%).`
          : `${input.participation_pct}% of assigned people checked in during the last 14 days.`,
    });
  }

  if (input.new_hire_share != null) {
    const share = clamp01(input.new_hire_share);
    drivers.push({
      key: 'new_hire',
      label: 'New-hire concentration',
      weight: 25,
      value: clamp01(share / 0.35),
      detail: `${Math.round(share * 100)}% of people here started in the last 90 days.`,
    });
  }

  if (input.high_load_pct != null) {
    const value = clamp01((input.high_load_pct - 40) / 40);
    drivers.push({
      key: 'load',
      label: 'High-load share',
      weight: 20,
      value,
      detail: `${input.high_load_pct}% of the people who checked in reported high load.`,
    });
  }

  if (input.span != null && input.span > 0) {
    drivers.push({
      key: 'span',
      label: 'Manager span',
      weight: 20,
      value: clamp01((input.span - 12) / 12),
      detail: `About ${input.span} people per manager here.`,
    });
  }

  const totalWeight = drivers.reduce((sum, d) => sum + d.weight, 0);
  const index = totalWeight
    ? Math.round((drivers.reduce((sum, d) => sum + d.value * d.weight, 0) / totalWeight) * 100)
    : null;

  drivers.forEach((d) => {
    d.points = totalWeight ? Math.round((d.value * d.weight * 100) / totalWeight) : 0;
  });

  const baseline = a.baseline_annual_attrition_pct;
  const projected =
    index == null
      ? null
      : Math.round(
          Math.min(65, Math.max(5, baseline + ((index - 50) / 50) * 12)) * 10,
        ) / 10;

  const expectedLeavers =
    projected == null || !headcount ? null : Math.round(headcount * (projected / 100) * 10) / 10;

  const costPerReplacement =
    typeof input.replacement_cost === 'number' && Number.isFinite(input.replacement_cost)
      ? input.replacement_cost
      : a.replacement_cost;

  const costAtRisk =
    expectedLeavers == null ? null : Math.round((expectedLeavers * costPerReplacement) / 100) * 100;

  return {
    headcount,
    risk_index: index,
    band: bandFor(index),
    drivers: drivers.sort((x, y) => y.points - x.points),
    drivers_used: drivers.length,
    weights_used: totalWeight,
    projected_attrition_pct: projected,
    expected_leavers: expectedLeavers,
    cost_at_risk: costAtRisk,
    cost_per_replacement: Math.round(costPerReplacement),
    currency: a.currency,
    basis: {
      baseline_annual_attrition_pct: baseline,
      replacement_cost: Math.round(costPerReplacement),
      ramp_months: a.ramp_months,
      productivity_loss_pct: a.productivity_loss_pct,
    },
  };
}

/**
 * Actual attrition against the ceiling written into the contract.
 *
 * This reads only what an operator entered. A missing leaver count is
 * 'unknown', never zero: a contract cannot be shown as met when nobody has
 * counted who left.
 */
export function contractStatus(input: {
  leavers?: number | null;
  headcount?: number | null;
  threshold_pct?: number | null;
}) {
  const leavers = typeof input.leavers === 'number' && Number.isFinite(input.leavers) ? input.leavers : null;
  const headcount =
    typeof input.headcount === 'number' && input.headcount > 0 ? input.headcount : null;
  const threshold =
    typeof input.threshold_pct === 'number' && Number.isFinite(input.threshold_pct)
      ? input.threshold_pct
      : null;

  if (leavers == null || headcount == null) {
    return {
      status: 'unknown' as const,
      actual_attrition_pct: null,
      threshold_pct: threshold,
      gap_pp: null,
      leavers,
      headcount,
    };
  }

  const actual = Math.round((leavers / headcount) * 1000) / 10;
  if (threshold == null) {
    return {
      status: 'unknown' as const,
      actual_attrition_pct: actual,
      threshold_pct: null,
      gap_pp: null,
      leavers,
      headcount,
    };
  }

  const gap = Math.round((actual - threshold) * 10) / 10;
  return {
    status: actual > threshold ? ('breached' as const) : actual >= threshold * 0.8 ? ('approaching' as const) : ('within' as const),
    actual_attrition_pct: actual,
    threshold_pct: threshold,
    gap_pp: gap,
    leavers,
    headcount,
  };
}
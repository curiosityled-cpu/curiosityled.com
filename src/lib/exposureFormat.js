/**
 * Formatting shared by every exposure surface, so a dollar figure or a risk
 * band reads the same in the Hub, the pack and the ledger.
 */

export function money(value, currency = "USD") {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(Number(value));
  } catch {
    return `$${Math.round(Number(value)).toLocaleString()}`;
  }
}

export const BAND_STYLE = {
  low: { label: "Low", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  elevated: { label: "Elevated", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  high: { label: "High", cls: "bg-red-50 text-red-700 border-red-200" },
  unknown: { label: "Not enough data", cls: "bg-gray-100 text-gray-600 border-gray-200" },
};

export const CONTRACT_STYLE = {
  within: { label: "Within ceiling", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  approaching: { label: "Approaching ceiling", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  breached: { label: "Above ceiling", cls: "bg-red-50 text-red-700 border-red-200" },
  unknown: { label: "No leaver count", cls: "bg-gray-100 text-gray-600 border-gray-200" },
};

export function deltaLabel(delta, unit = "pts") {
  if (delta == null || !Number.isFinite(Number(delta))) return "no prior window";
  const rounded = Math.round(Number(delta) * 10) / 10;
  if (rounded === 0) return `flat vs prior`;
  return `${rounded > 0 ? "+" : ""}${rounded} ${unit} vs prior`;
}

export const INTERVENTION_TYPE_LABEL = {
  one_on_one_cadence: "1:1 cadence",
  manager_coaching: "Manager coaching",
  manager_training: "Manager training",
  schedule_change: "Schedule change",
  workload_rebalance: "Workload rebalance",
  recognition: "Recognition",
  career_conversation: "Career conversation",
  hiring: "Hiring",
  other: "Other",
};
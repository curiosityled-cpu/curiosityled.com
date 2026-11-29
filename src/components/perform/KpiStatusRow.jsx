import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

const DIRECTION_ICONS = {
  higher_better: { icon: TrendingUp, color: "text-emerald-600" },
  lower_better: { icon: TrendingDown, color: "text-blue-600" },
  maintain: { icon: Minus, color: "text-amber-600" },
};

/** One KPI as a scorecard row: what it is, where it stands, whether it is on track. */
export default function KpiStatusRow({ kpi }) {
  const hasValues = kpi.current_value != null && kpi.target_value != null;
  const dir = DIRECTION_ICONS[kpi.direction] || DIRECTION_ICONS.higher_better;
  const Icon = dir.icon;
  const onTrack =
    hasValues &&
    (kpi.direction === "lower_better"
      ? kpi.current_value <= kpi.target_value
      : kpi.direction === "maintain"
        ? Math.abs(kpi.current_value - kpi.target_value) <= kpi.target_value * 0.05
        : kpi.current_value >= kpi.target_value);

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <Icon className={`h-3 w-3 flex-shrink-0 ${dir.color}`} />
        <p className="truncate text-xs text-foreground">{kpi.title}</p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-1.5">
        {hasValues && (
          <>
            <span
              className={`text-[10px] font-semibold ${
                onTrack ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {kpi.current_value}
              {kpi.unit}
            </span>
            <span className="text-[10px] text-muted-foreground">
              / {kpi.target_value}
              {kpi.unit}
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                onTrack ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
              }`}
            >
              {onTrack ? "On" : "Off"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
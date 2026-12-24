import React from "react";
import { CheckCircle2, AlertTriangle, CircleDashed } from "lucide-react";
import { FEATURE_GROUPS } from "@/lib/demoFeatures";

/**
 * What the demonstration can actually show.
 *
 * Counts come from the live database, so an empty surface is visible before a
 * buyer sees it rather than during the walkthrough. A group is only marked
 * ready when every record behind it exists.
 */
export default function DemoCoverageMatrix({ counts = {}, loading = false }) {
  const statusFor = (entity) => {
    const value = counts?.[entity];
    if (value === undefined || value === null) return "unknown";
    if (value === 0) return "empty";
    if (value < 3) return "thin";
    return "ready";
  };

  const style = {
    ready: { icon: CheckCircle2, className: "text-emerald-600", label: "Ready" },
    thin: { icon: AlertTriangle, className: "text-amber-600", label: "Thin" },
    empty: { icon: CircleDashed, className: "text-red-500", label: "Empty" },
    unknown: { icon: CircleDashed, className: "text-gray-400", label: "Unknown" },
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {FEATURE_GROUPS.map((group) => {
        const ready = group.items.filter((item) => statusFor(item.entity) === "ready").length;
        return (
          <div key={group.key} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-sm font-bold tracking-tight text-foreground">{group.label}</h3>
              <span className="text-xs font-medium text-muted-foreground">
                {ready}/{group.items.length} ready
              </span>
            </div>
            <ul className="space-y-1.5">
              {group.items.map((item) => {
                const status = statusFor(item.entity);
                const Icon = style[status].icon;
                const count = counts?.[item.entity];
                return (
                  <li key={item.entity} className="flex items-center gap-2 text-xs">
                    <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${style[status].className}`} />
                    <span className="flex-1 truncate text-foreground">{item.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {loading ? "…" : count === undefined || count === null ? "—" : count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
import React from "react";
import { CheckCircle2, Circle, Target } from "lucide-react";
import { cn } from "@/lib/utils";

/** Today's missions — countable actions taken from the learner's own path. */
export default function JourneyMissions({ missions = [], onSelectStep }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <Target className="h-3.5 w-3.5 text-[var(--pf-accent)]" />
        <h3 className="text-[13px] font-bold text-[var(--pf-text)]">Today&rsquo;s missions</h3>
      </div>
      <p className="mt-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
        Small, countable actions from this path. Nothing here is guessed or scored.
      </p>

      <ul className="mt-3 space-y-2">
        {missions.map((mission) => {
          const complete = mission.total > 0 && mission.done >= mission.total;
          const actionable = !!mission.stepKey;

          return (
            <li key={mission.id}>
              <button
                type="button"
                onClick={() => actionable && onSelectStep?.(mission.stepKey)}
                disabled={!actionable}
                className={cn(
                  "w-full rounded-xl border px-3 py-2.5 text-left transition-colors",
                  complete
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-[var(--pf-soft-border)] bg-[var(--pf-soft)]",
                  actionable && "hover:border-[var(--pf-accent)]/60"
                )}
              >
                <div className="flex items-start gap-2">
                  {complete ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--pf-muted)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-[12px] font-semibold leading-snug",
                        complete ? "text-emerald-800" : "text-[var(--pf-text)]"
                      )}
                    >
                      {mission.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-[1.4] text-[var(--pf-muted)]">
                      {mission.detail}
                    </p>
                  </div>
                  <span className="flex-shrink-0 text-[11px] font-bold tabular-nums text-[var(--pf-muted)]">
                    {mission.done}/{mission.total}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
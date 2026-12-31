import React from "react";
import { cn } from "@/lib/utils";

/**
 * The activity zones of one chapter environment.
 *
 * A chapter that fits in one area shows no rail at all — there is nothing to
 * choose. When a chapter needs more room, its connected areas appear here, in
 * order, each naming itself and how many activities it holds. The area holding the
 * next eligible activity carries the Wayfinder badge, so a learner is guided to the
 * right room without the rail changing anything about eligibility.
 */
export default function ZoneRail({ zones, activeId, nextZoneId, onSelect }) {
  if (!zones || zones.length < 2) return null;

  return (
    <div
      role="group"
      aria-label="Activity areas in this environment"
      className="flex items-center gap-1.5 overflow-x-auto pb-1"
    >
      {zones.map((zone) => {
        const active = zone.id === activeId;
        const isNext = zone.id === nextZoneId;
        return (
          <button
            key={zone.id}
            type="button"
            onClick={() => onSelect(zone.id)}
            aria-pressed={active}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            <span>{zone.label}</span>
            <span className="tabular-nums opacity-70">{zone.pins.length}</span>
            {isNext && (
              <span className="rounded bg-[#0202ff] px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                Next
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
import React from "react";
import { Compass, Lock, Check, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Level 0 — the sector overview.
 *
 * Shown only when a journey cannot be presented as one Star System at accessible
 * target sizes. Each sector is a destination here, laid out by the same
 * generator the system uses, so the learner meets one idea at every scale: a
 * place you can enter, not a card grid.
 *
 * A sector is a presentation grouping. It carries the status of the chapters it
 * holds and nothing of its own — opening one never unlocks, completes or gates
 * anything.
 */

const STATUS_STYLES = {
  completed: { ring: "border-emerald-400/60", dot: "bg-emerald-400", text: "text-emerald-300" },
  current: { ring: "border-[#6f8bff]", dot: "bg-[#0202ff]", text: "text-[#a9bbff]" },
  available: { ring: "border-sky-300/50", dot: "bg-sky-300", text: "text-sky-200" },
  locked: { ring: "border-white/20", dot: "bg-white/30", text: "text-white/50" },
  empty: { ring: "border-amber-300/50", dot: "bg-amber-300", text: "text-amber-200" },
};

export default function SectorOverview({
  sectors = [],
  links = [],
  recommendedSectorId,
  onOpenSector,
  reduceMotion,
  capacity,
}) {
  const position = (sector) => ({ x: sector.x * 16, y: sector.y * 9 });
  const byId = new Map(sectors.map((sector) => [sector.id, sector]));

  return (
    <div className="absolute inset-0">
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {links.map((link, index) => {
          const from = byId.get(link.from?.split(":")[1]);
          const to = byId.get(link.to?.split(":")[1]);
          if (!from || !to) return null;
          const a = position(from);
          const b = position(to);
          return (
            <path
              key={index}
              d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`}
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.4"
              strokeDasharray="7 6"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {sectors.map((sector) => {
        const style = STATUS_STYLES[sector.status] || STATUS_STYLES.available;
        const isWayfinder = sector.id === recommendedSectorId;
        return (
          <div
            key={sector.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${sector.x}%`, top: `${sector.y}%` }}
          >
            <button
              type="button"
              onClick={() => onOpenSector(sector)}
              aria-label={`${sector.label}, ${sector.count} ${
                sector.count === 1 ? "chapter" : "chapters"
              }, ${sector.status}${isWayfinder ? ", recommended next" : ""}`}
              className="group relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center"
            >
              {isWayfinder && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute h-16 w-16 rounded-full border border-[#8fa8ff]/60",
                    !reduceMotion && "lj-halo"
                  )}
                />
              )}
              <span
                className={cn(
                  "relative flex h-12 w-12 items-center justify-center rounded-full border bg-[#0a1124]/85 text-[13px] font-bold text-white/90 shadow-[0_0_18px_rgba(90,130,255,0.25)] transition group-hover:scale-105 group-hover:border-white/50",
                  style.ring
                )}
              >
                {sector.status === "completed" ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : sector.status === "locked" ? (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  sector.ordinal
                )}
              </span>
              <span className="mt-1.5 flex max-w-[9rem] items-center gap-1 text-center text-[10.5px] font-semibold leading-tight text-white/70">
                <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot)} />
                <span className="truncate">{sector.label}</span>
              </span>
              <span className="text-[10px] font-medium text-white/40">
                {sector.count} {sector.count === 1 ? "chapter" : "chapters"}
              </span>
            </button>
          </div>
        );
      })}

      {/* One line, above the markers' lowest row rather than over it: on a phone
          stage the old two-line footer sat on top of the bottom sector. */}
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center gap-1.5">
        <Compass className="h-3 w-3 shrink-0 text-white/40" aria-hidden="true" />
        <span className="truncate text-[10px] font-semibold text-white/50">
          {sectors.length} sectors · up to {capacity} chapters each · choose one to explore
        </span>
      </div>
    </div>
  );
}
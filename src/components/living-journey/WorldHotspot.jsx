import React from "react";
import { Check, Lock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/**
 * One labeled place in the world. It is a real button: keyboard reachable, named
 * for screen readers, and never the only way to reach a mission — list mode is
 * always the equivalent path.
 */
export default function WorldHotspot({ hotspot, mission, state, selected, index, onSelect }) {
  if (!mission) return null;
  const style = stepStyle(mission.kind);
  const Icon = style.icon;
  const done = state === "completed";
  const locked = state === "locked";

  return (
    <button
      type="button"
      onClick={() => !locked && onSelect(mission.key)}
      aria-pressed={selected}
      aria-disabled={locked}
      aria-label={`${hotspot.label || mission.title} — ${style.label}${done ? ", complete" : locked ? ", locked" : ""}`}
      style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
      className={cn(
        "group absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full",
        locked ? "cursor-not-allowed" : "cursor-pointer",
        FOCUS
      )}
    >
      <span className="flex items-center gap-2">
        <span
          className={cn(
            "relative grid h-10 w-10 place-items-center rounded-full border-2 shadow-lg transition-transform",
            done && "border-emerald-400 bg-emerald-500 text-white",
            locked && "border-dashed border-white/40 bg-black/45 text-white/70 backdrop-blur",
            !done && !locked && "border-white/70 bg-black/45 text-white backdrop-blur",
            !locked && "group-hover:scale-105",
            selected && !done && !locked && "border-white bg-[#0202ff] text-white ring-4 ring-white/25"
          )}
        >
          {done ? (
            <Check className="h-4 w-4" />
          ) : locked ? (
            <Lock className="h-3.5 w-3.5" />
          ) : (
            <Icon className="h-4 w-4" />
          )}
          {!done && !locked && (
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] font-extrabold text-slate-900">
              {index + 1}
            </span>
          )}
        </span>

        <span
          className={cn(
            "hidden max-w-[11rem] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-md sm:flex",
            done && "bg-emerald-500/95 text-white",
            locked && "bg-black/55 text-white/70",
            !done && !locked && "bg-white/95 text-slate-900"
          )}
        >
          <MapPin className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{hotspot.label || mission.title}</span>
        </span>
      </span>
    </button>
  );
}
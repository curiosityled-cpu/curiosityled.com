import React from "react";
import { Check, Lock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/**
 * One labeled place in the world. It is a real button: keyboard reachable, named
 * for screen readers, and never the only way to reach an activity — list mode is
 * always the equivalent path.
 *
 * Its state reads without colour: a tick means complete, a padlock means the
 * activities here are not open yet, and the type icon says what kind of work the
 * place holds. A locked place can still be selected, so what it holds stays
 * readable; nothing in it can be launched from here either way.
 */
export default function WorldHotspot({
  hotspot,
  mission,
  state,
  selected,
  dimmed,
  index,
  compact = false,
  onSelect,
}) {
  if (!mission) return null;
  const style = stepStyle(mission.kind);
  const Icon = style.icon;
  const done = state === "completed";
  const locked = state === "locked";

  return (
    <button
      type="button"
      onClick={() => onSelect(mission.key)}
      aria-pressed={selected}
      aria-label={`${hotspot.pinLabel || hotspot.label || mission.title} — ${style.label}${
        done ? ", complete" : locked ? ", locked" : ""
      }${selected ? ", selected" : ""}`}
      style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
      className={cn(
        "group absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity",
        dimmed ? "opacity-45 hover:opacity-100 focus-visible:opacity-100" : "opacity-100",
        FOCUS
      )}
    >
      <span className="flex items-center gap-2">
        <span
          className={cn(
            "relative grid h-11 w-11 place-items-center rounded-full border-2 shadow-lg transition-transform motion-safe:group-hover:scale-105",
            done && "border-emerald-300 bg-emerald-500 text-white",
            locked && "border-dashed border-white/45 bg-black/50 text-white/75 backdrop-blur",
            !done && !locked && "border-white/70 bg-black/50 text-white backdrop-blur",
            selected && "border-white bg-[#0202ff] text-white ring-4 ring-white/30"
          )}
        >
          {done ? (
            <Check className="h-4 w-4" aria-hidden />
          ) : locked ? (
            <Lock className="h-4 w-4" aria-hidden />
          ) : (
            <Icon className="h-4 w-4" aria-hidden />
          )}
          {!done && !locked && (
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] font-extrabold text-slate-900">
              {index + 1}
            </span>
          )}
        </span>

        <span
          className={cn(
            "max-w-[11rem] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-md",
            // Compact places sit close together, so the name appears on hover or
            // keyboard focus instead of always — the panel names the selected one.
            compact
              ? "hidden group-hover:flex group-focus-visible:flex"
              : "hidden sm:flex",
            done && "bg-emerald-500/95 text-white",
            locked && "bg-black/60 text-white/75",
            !done && !locked && "bg-white/95 text-slate-900",
            selected && "bg-white text-slate-900 ring-1 ring-white/60"
          )}
        >
          <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden />
          <span className="truncate">{hotspot.pinLabel || hotspot.label || mission.title}</span>
        </span>
      </span>
    </button>
  );
}
import React from "react";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";
import { MARKER_DOT } from "@/lib/living-journey/markerLayout";

/**
 * One activity, standing in a chapter's environment.
 *
 * Same contract as an overview destination: a 44px control around a 26px dot,
 * fixed in size and position through hover, focus and selection, with its name
 * in a tooltip rendered beside it rather than inside it. State reads without
 * colour — a tick means complete, a padlock means the activities here are not
 * open yet, otherwise the icon says what kind of work it is.
 *
 * The Wayfinder is a separate ring layer, so the marker itself never moves.
 */
const DOT_TONE = {
  open: "bg-white text-slate-900 ring-1 ring-slate-900/20",
  completed: "bg-emerald-500 text-white ring-1 ring-emerald-950/25",
  locked: "bg-slate-800/90 text-white/75 ring-1 ring-white/30",
};

export default function WorldHotspot({
  hotspot,
  mission,
  state,
  selected,
  dimmed,
  isNext = false,
  motionOn = true,
  onHover,
  onSelect,
}) {
  if (!mission) return null;

  const style = stepStyle(mission.kind);
  const Icon = style.icon;
  const done = state === "completed";
  const locked = state === "locked";
  const tone = done ? "completed" : locked ? "locked" : "open";

  const name = hotspot.pinLabel || hotspot.label || mission.title;

  return (
    <button
      type="button"
      onClick={() => onSelect(mission.key)}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") onHover?.(mission.key);
      }}
      onPointerLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(mission.key)}
      onBlur={() => onHover?.(null)}
      aria-pressed={selected}
      aria-label={`${name} — ${style.label}${done ? ", complete" : locked ? ", locked" : ""}${
        selected ? ", selected" : ""
      }`}
      style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
      className="absolute z-20 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus:outline-none focus-visible:z-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-2 focus-visible:ring-slate-950/85"
    >
      {isNext && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 m-auto h-[40px] w-[40px] rounded-full ring-2 ring-[#0202ff]/85",
            motionOn && "lj-halo"
          )}
        />
      )}

      <span
        aria-hidden
        style={{ height: MARKER_DOT, width: MARKER_DOT }}
        className={cn(
          "relative grid place-items-center rounded-full shadow-[0_2px_10px_rgba(2,6,23,0.5)] transition-colors duration-150",
          DOT_TONE[tone],
          selected && !isNext && "ring-2 ring-[#0202ff] ring-offset-2 ring-offset-white",
          dimmed && !selected && "opacity-85"
        )}
      >
        {done ? (
          <Check className="h-[13px] w-[13px]" />
        ) : locked ? (
          <Lock className="h-[13px] w-[13px]" />
        ) : (
          <Icon className="h-[13px] w-[13px]" />
        )}
      </span>
    </button>
  );
}
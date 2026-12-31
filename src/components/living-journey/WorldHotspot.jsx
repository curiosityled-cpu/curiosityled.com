import React from "react";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/**
 * One activity, standing in the chapter's environment.
 *
 * The marker is a fixed 44 px target. Nothing about it changes size, position or
 * shape between resting, hovered, focused, selected or recommended states — only
 * its colour, border, ring and glow do. That is what keeps neighbouring markers
 * still while the pointer moves across them, and it is why the activity's name
 * lives in a separate anchored tooltip rather than in a chip that would expand
 * the control.
 *
 * Its state reads without colour: a tick means complete, a padlock means the
 * activity is not open yet, and the type icon says what kind of work it is. A
 * locked activity can still be selected, so what it holds stays readable.
 */
export default function WorldHotspot({
  hotspot,
  mission,
  state,
  selected,
  recommended,
  dimmed,
  index,
  onSelect,
  onHoverChange,
}) {
  if (!mission) return null;
  const style = stepStyle(mission.kind);
  const Icon = style.icon;
  const done = state === "completed";
  const locked = state === "locked";
  const name = hotspot.pinLabel || hotspot.label || mission.title;

  // The recommendation outranks selection and hovering: it must stay identifiable
  // whatever else is going on, so it is never dimmed by another selection.
  const muted = dimmed && !selected && !recommended;

  const illumination =
    recommended && selected
      ? "shadow-[0_0_0_3px_rgba(2,2,255,0.30),0_0_0_6px_rgba(255,255,255,0.40),0_0_22px_7px_rgba(130,160,255,0.45)]"
      : recommended
        ? "shadow-[0_0_0_3px_rgba(2,2,255,0.30),0_0_22px_7px_rgba(130,160,255,0.45)]"
        : selected
          ? "shadow-[0_0_0_3px_rgba(255,255,255,0.45)]"
          : "shadow-lg";

  return (
    <button
      type="button"
      onClick={() => onSelect?.(mission.key)}
      onPointerEnter={() => onHoverChange?.(hotspot.id)}
      onPointerLeave={() => onHoverChange?.(null)}
      onFocus={() => onHoverChange?.(hotspot.id)}
      onBlur={() => onHoverChange?.(null)}
      aria-pressed={selected}
      aria-label={`${name} — ${style.label}${done ? ", complete" : locked ? ", not open yet" : ""}${
        recommended ? ", next step" : ""
      }${selected ? ", selected" : ""}`}
      data-hotspot={hotspot.id}
      style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
      className={cn(
        "group absolute z-20 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full",
        "transition-opacity duration-200",
        muted ? "opacity-65" : "opacity-100",
        FOCUS
      )}
    >
      {/* The hover and focus cue: a ring that fades in, no change to the box. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-1 rounded-full ring-2 ring-white/0 transition-shadow duration-200 group-hover:ring-white/45 group-focus-visible:ring-white/70"
      />

      <span
        className={cn(
          "absolute inset-0 grid place-items-center rounded-full border-2",
          "transition-[background-color,border-color,box-shadow] duration-200",
          done && "border-emerald-300/90 bg-emerald-500/90 text-white",
          locked && "border-dashed border-white/50 bg-slate-900/55 text-white/80",
          !done && !locked && "border-white/70 bg-slate-900/55 text-white",
          recommended && "border-[#cfe0ff] bg-[#0202ff] text-white",
          selected && "border-white bg-[#0202ff] text-white",
          illumination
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
          <span
            aria-hidden
            className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] font-extrabold text-slate-900 ring-1 ring-slate-900/10"
          >
            {index + 1}
          </span>
        )}
      </span>
    </button>
  );
}
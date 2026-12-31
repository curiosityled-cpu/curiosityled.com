import React from "react";
import { ArrowRight, Check, Lock, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { destinationCopy } from "@/lib/living-journey/destinationCopy";
import { MARKER_DOT } from "@/lib/living-journey/markerLayout";

/**
 * One chapter, standing in the world.
 *
 * The control is a 44px hit area; the thing you see is a 26px dot inside it.
 * Nothing about either changes on hover, focus or selection — no scaling, no
 * lifting, no growing ring — so hovering one place can never move it or a
 * neighbour. Status is carried by the dot's fill and a single icon, and the
 * name lives in a tooltip rendered beside the marker by the canvas.
 *
 * The Wayfinder is the only extra treatment: a static ring plus a halo that
 * expands on its own layer, leaving the marker itself fixed. With motion off the
 * ring remains and the halo simply is not drawn.
 */
const DOT_TONE = {
  current: "bg-[#0202ff] text-white ring-1 ring-white/70",
  available: "bg-white text-slate-900 ring-1 ring-slate-900/20",
  completed: "bg-emerald-500 text-white ring-1 ring-emerald-950/25",
  locked: "bg-slate-800/90 text-white/75 ring-1 ring-white/30",
  empty: "bg-amber-400 text-slate-900 ring-1 ring-amber-950/25",
};

export default function WorldDestinationMarker({
  slot,
  row,
  state,
  selected,
  isCurrent,
  dimmed,
  flash,
  motionOn = true,
  onHover,
  onSelect,
  onOpen,
}) {
  const copy = destinationCopy(row, isCurrent, state);
  const Icon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : ArrowRight;

  const accessibleName = [
    row.chapter.label,
    row.chapter.range,
    copy.chip,
    copy.detail,
    isCurrent ? "Current destination" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <button
      type="button"
      onClick={() => {
        // Choosing a place takes the learner into it — the panel still shows the
        // destination on the way back, and hovering alone browses without leaving.
        onSelect(row.chapter.key);
        onOpen?.(row.chapter.key);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") onHover?.(row.chapter.key);
      }}
      onPointerLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(row.chapter.key)}
      onBlur={() => onHover?.(null)}
      aria-label={accessibleName}
      data-destination={row.chapter.key}
      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
      className="absolute z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus:outline-none focus-visible:z-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {isCurrent && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 m-auto h-[40px] w-[40px] rounded-full ring-2 ring-[#0202ff]/80",
            motionOn && "lj-halo"
          )}
        />
      )}

      {flash && motionOn && (
        <span
          aria-hidden
          className="lj-flash pointer-events-none absolute inset-0 m-auto h-[30px] w-[30px] rounded-full ring-2 ring-emerald-300"
        />
      )}

      <span
        aria-hidden
        style={{ height: MARKER_DOT, width: MARKER_DOT }}
        className={cn(
          "relative grid place-items-center rounded-full shadow-[0_2px_10px_rgba(2,6,23,0.5)] transition-colors duration-150",
          DOT_TONE[copy.tone],
          // The Wayfinder already emphasises this place with its ring and label,
          // so selection does not add a third outline on top of it.
          selected && !isCurrent && "ring-2 ring-[#0202ff] ring-offset-2 ring-offset-white",
          dimmed && !selected && "opacity-85"
        )}
      >
        <Icon className="h-[13px] w-[13px]" />
      </span>
    </button>
  );
}
import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Lock, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { destinationCopy } from "@/lib/living-journey/destinationCopy";

/**
 * One chapter, standing in the world.
 *
 * The button *is* the architectural region: its box is the calibrated ellipse over
 * the building, room or terrain feature, so clicking the place selects the
 * chapter. The compact label chip is part of the same control — one focus stop per
 * chapter, never a separate pin and region to tab through.
 *
 * Motion is responsive, never decorative: the region lights on hover and focus,
 * the pin lifts slightly when selected, destinations arrive in a short stagger,
 * and a genuine progress change lights the place once. Selection is presentation
 * only — nothing here opens a chapter or touches progress.
 */

const ALIGN = {
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
};

const REGION_TONE = {
  current: "ring-2 ring-[#0202ff]/75 bg-[#0202ff]/10 shadow-[0_0_28px_rgba(2,2,255,0.28)]",
  available: "ring-1 ring-white/55 bg-white/5",
  completed: "ring-1 ring-emerald-300/70 bg-emerald-300/10",
  locked: "ring-1 ring-white/30 bg-slate-900/15",
  empty: "ring-1 ring-amber-300/70 bg-amber-200/10",
};

const PIN_TONE = {
  current: "bg-[#0202ff] text-white",
  available: "bg-white text-slate-800",
  completed: "bg-emerald-500 text-white",
  locked: "bg-slate-700/85 text-white/85",
  empty: "bg-amber-400 text-slate-900",
};

export default function WorldDestinationMarker({
  slot,
  row,
  state,
  selected,
  isCurrent,
  dimmed,
  flash,
  index = 0,
  onSelect,
}) {
  const reduceMotion = useReducedMotion();
  const copy = destinationCopy(row, isCurrent, state);
  const StatusIcon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : ArrowRight;
  const align = ALIGN[slot.labelAlign] || ALIGN.bottom;

  const accessibleName = [
    row.chapter.label,
    row.chapter.range,
    slot.place || slot.label,
    copy.chip,
    copy.detail,
    isCurrent ? "Recommended" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(row.chapter.key)}
      aria-pressed={selected}
      aria-label={accessibleName}
      title={`${row.chapter.label} · ${copy.chip}`}
      data-destination={row.chapter.key}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.34 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="group absolute z-10 rounded-[50%] focus:outline-none focus-visible:z-30"
      style={{
        left: `${slot.x - slot.rx}%`,
        top: `${slot.y - slot.ry}%`,
        width: `${slot.rx * 2}%`,
        height: `${slot.ry * 2}%`,
      }}
    >
      {/* The region itself: a localised lighting treatment, never a solid block. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 rounded-[50%] transition-all duration-200",
          REGION_TONE[copy.tone],
          dimmed && !selected && "opacity-70",
          "group-hover:ring-2 group-hover:ring-white/80 group-hover:bg-white/10",
          selected && "ring-[3px] ring-[#0202ff] bg-[#0202ff]/15 group-hover:ring-[#0202ff]",
          "group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-slate-900"
        )}
      />

      {/* A soft surface highlight on hover or keyboard focus: depth, not glow. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[50%] bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.26),rgba(255,255,255,0)_70%)] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      {/* The recommendation announces itself once, on arrival. */}
      {isCurrent && !reduceMotion && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[50%] ring-2 ring-[#0202ff]"
          initial={{ opacity: 0.5, scale: 0.9 }}
          animate={{ opacity: 0, scale: 1.22 }}
          transition={{ duration: 1.4, delay: 0.9, ease: "easeOut" }}
        />
      )}

      {/* A genuine progress change lights the place once. */}
      {flash && !reduceMotion && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[50%] ring-2 ring-emerald-300"
          initial={{ opacity: 0.65, scale: 0.92 }}
          animate={{ opacity: 0, scale: 1.3 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      )}

      {/* A small anchor so the control is visible on artwork of any tone. */}
      <span
        aria-hidden
        className={cn(
          "absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-md ring-1 ring-black/10 transition-transform duration-200",
          PIN_TONE[copy.tone],
          "group-hover:scale-105 group-focus-visible:scale-110",
          selected && "scale-110",
          isCurrent && "ring-2 ring-white/70"
        )}
      >
        <StatusIcon className="h-3.5 w-3.5" />
      </span>

      {/* The compact label: secondary to the artwork, part of the same control. */}
      <span
        className={cn(
          "pointer-events-auto absolute flex max-w-[11rem] flex-col items-start gap-0.5 rounded-lg border border-slate-900/10 bg-white/95 px-2 py-1 text-left shadow-sm backdrop-blur-sm transition-colors duration-200",
          align,
          "group-hover:border-[#0202ff]/30",
          selected && "border-[#0202ff]/50 ring-1 ring-[#0202ff]/40"
        )}
      >
        <span className="flex w-full items-center gap-1">
          {isCurrent && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0202ff]" />}
          <span className="truncate text-[10.5px] font-bold leading-tight text-slate-900">
            {row.chapter.label}
          </span>
        </span>
        <span className="text-[8.5px] font-bold uppercase tracking-[0.1em] text-slate-500">{copy.chip}</span>
      </span>
    </motion.button>
  );
}
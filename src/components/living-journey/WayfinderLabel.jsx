import React from "react";
import { tooltipPlacement } from "@/lib/living-journey/markerLayout";

/**
 * The Wayfinder's words: "Current destination" on the overview, "Next activity"
 * inside a chapter. Anchored with the same collision-aware placement as a
 * tooltip, so it sits beside its marker rather than over a neighbour.
 *
 * It never moves or resizes the marker it labels.
 */
export default function WayfinderLabel({ x, y, text }) {
  const { style } = tooltipPlacement(x, y);

  return (
    <span
      aria-hidden
      style={style}
      className="pointer-events-none absolute z-30 w-max max-w-[11rem] rounded-full border border-[#0202ff]/25 bg-white/96 px-2 py-0.5 text-[9.5px] font-extrabold uppercase leading-relaxed tracking-[0.12em] text-[#0202ff] shadow-sm backdrop-blur-sm"
    >
      {text}
    </span>
  );
}
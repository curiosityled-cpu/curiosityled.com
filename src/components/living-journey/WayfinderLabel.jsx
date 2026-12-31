import React from "react";
import { tooltipPlacement } from "@/lib/living-journey/markerLayout";

/**
 * The Wayfinder's words: "Current destination" on the overview, "Next activity"
 * inside a chapter. Anchored with the same collision-aware placement as a
 * tooltip, so it sits beside its marker rather than over a neighbour.
 *
 * It never moves or resizes the marker it labels.
 *
 * Readability: a solid brand-filled pill with white text, which holds its
 * contrast over any artwork in either appearance mode. The previous translucent
 * white pill relied on the brand blue as text, and in dark mode that blue is
 * remapped to a pale tint — pale on white. This pairing cannot invert.
 */
export default function WayfinderLabel({ x, y, text }) {
  const { style } = tooltipPlacement(x, y);

  return (
    <span
      aria-hidden
      style={style}
      className="pointer-events-none absolute z-30 w-max max-w-[12rem] whitespace-normal rounded-full bg-[#0202ff] px-2.5 py-1 text-[10px] font-extrabold uppercase leading-relaxed tracking-[0.11em] text-white shadow-[0_8px_20px_-8px_rgba(2,6,23,0.85)]"
    >
      {text}
    </span>
  );
}
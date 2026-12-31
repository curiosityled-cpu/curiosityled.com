import React from "react";
import { tooltipPlacement } from "@/lib/living-journey/markerLayout";

/**
 * One floating tooltip, anchored beside the marker it belongs to.
 *
 * It is a sibling of the marker rather than part of it, so showing it can never
 * resize, translate or reflow the control underneath. Titles wrap instead of
 * truncating, the box is clamped inward near the artwork's edges, and only one
 * is ever rendered because the canvas keeps a single hovered key.
 *
 * `aria-hidden`: the marker's own accessible name already says all of this, so a
 * screen reader is never told it twice.
 */
export default function MarkerTooltip({ x, y, title, meta }) {
  const { style } = tooltipPlacement(x, y);

  return (
    <div
      aria-hidden
      style={style}
      className="pointer-events-none absolute z-40 w-max max-w-[min(13rem,52%)] rounded-lg border border-slate-900/12 bg-white/97 px-2.5 py-1.5 text-left shadow-[0_12px_32px_-14px_rgba(2,6,23,0.6)] backdrop-blur-sm"
    >
      <p className="whitespace-normal break-words text-[11.5px] font-bold leading-snug text-slate-900">
        {title}
      </p>
      {meta && (
        <p className="mt-0.5 whitespace-normal text-[9.5px] font-bold uppercase leading-snug tracking-[0.1em] text-slate-500">
          {meta}
        </p>
      )}
    </div>
  );
}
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
 * Readability: the surface and its text are an explicit, paired token pair
 * (`popover` / `popover-foreground`, `muted-foreground`), never an inherited
 * colour over artwork. The surface is fully opaque and sits above every marker,
 * so no theme, image or dark-mode remap can leave light text on a light box.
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
      className="pointer-events-none absolute z-40 w-max max-w-[min(15rem,58%)] rounded-xl border border-border bg-popover px-3 py-2 text-left shadow-[0_18px_44px_-18px_rgba(2,6,23,0.85)]"
    >
      <p className="whitespace-normal break-words text-[12.5px] font-bold leading-snug text-popover-foreground">
        {title}
      </p>
      {meta && (
        <p className="mt-1 whitespace-normal break-words text-[10.5px] font-bold uppercase leading-snug tracking-[0.09em] text-muted-foreground">
          {meta}
        </p>
      )}
    </div>
  );
}
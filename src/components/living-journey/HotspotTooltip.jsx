import React from "react";

/**
 * The activity title, anchored beside its marker.
 *
 * It is deliberately *not* part of the marker: it lives in the frame's own
 * coordinate space, so showing it can never resize, move or reflow the marker
 * next to it, and it never sits inside the marker's hit area. Only one is ever
 * mounted (the parent keeps a single hovered id), and it is `aria-hidden`
 * because the marker's own accessible name already carries the same title.
 *
 * Long titles wrap instead of truncating: the tooltip is for identifying an
 * activity, so cutting the name defeats it.
 */

const OFFSET = {
  top: "translate(-50%, calc(-100% - 14px))",
  bottom: "translate(-50%, 14px)",
  left: "translate(calc(-100% - 14px), -50%)",
  right: "translate(14px, -50%)",
};

export default function HotspotTooltip({ x, y, side = "top", title, caption, tone = "light" }) {
  if (!title) return null;

  return (
    <div
      aria-hidden
      role="presentation"
      className="pointer-events-none absolute z-30 w-max max-w-[13.5rem]"
      style={{ left: `${x}%`, top: `${y}%`, transform: OFFSET[side] || OFFSET.top }}
    >
      <div
        className={
          tone === "light"
            ? "rounded-lg border border-slate-900/10 bg-white/97 px-2.5 py-1.5 text-left shadow-[0_10px_26px_-14px_rgba(2,6,23,0.85)] backdrop-blur-sm"
            : "rounded-lg border border-white/15 bg-slate-950/90 px-2.5 py-1.5 text-left shadow-[0_10px_26px_-14px_rgba(2,6,23,0.9)] backdrop-blur-sm"
        }
      >
        <p
          className={
            tone === "light"
              ? "whitespace-normal break-words text-[11.5px] font-bold leading-snug text-slate-900"
              : "whitespace-normal break-words text-[11.5px] font-bold leading-snug text-white"
          }
        >
          {title}
        </p>
        {caption && (
          <p
            className={
              tone === "light"
                ? "mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-slate-500"
                : "mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/60"
            }
          >
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
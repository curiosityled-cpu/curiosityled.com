import React from "react";

/**
 * The travelling highlight on the Living Path.
 *
 * One short dash with a long gap: only ever one dash is visible at a time, so it
 * reads as a single point of light moving along the ribbon. The dash offset is
 * animated in CSS (see `lp-travel` in index.css) rather than by a JS timer or a
 * layout read on every frame — one compositor-only animation per pathway.
 *
 * It carries no state of its own: it travels the geometry it is given, so it can
 * never suggest a gate that the journey's own records do not have. Paused,
 * reduced-motion and off-screen states simply stop the animation; the pathway
 * itself stays drawn beneath it.
 */

/** dash + gap, in user units: the distance one loop advances the dash. */
const DASH = 20;
const GAP = 340;

export default function PathTraveler({
  d,
  color = "#fff4d8",
  width = 3,
  duration = 9,
  paused = false,
}) {
  if (!d) return null;

  const dash = `${DASH} ${GAP}`;

  return (
    <g aria-hidden className="pointer-events-none">
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width * 3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
        opacity={0.28}
        className="lp-traveler"
        style={{
          animationDuration: `${duration}s`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
        opacity={0.95}
        className="lp-traveler"
        style={{
          animationDuration: `${duration}s`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
    </g>
  );
}
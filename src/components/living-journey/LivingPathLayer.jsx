import React, { useMemo } from "react";
import { fullRoute, pathSegments, toPathD } from "@/lib/living-journey/livingPath";

/**
 * The Living Path layer.
 *
 * One SVG registered to the artwork's own coordinate system — the same viewBox as
 * the image's native pixels — so every route stays exactly on its ribbon, corridor
 * or trail at any rendered size. Strokes are drawn with `non-scaling-stroke`, so
 * the pathway keeps a readable weight on a 320px phone and on a 1440px desktop
 * alike instead of thinning out with the plate.
 *
 * Four layers, back to front:
 *   1. a dark foundation that separates the path from bright or busy artwork;
 *   2. a theme-tinted glow under the route that matters now;
 *   3. the primary pathway, toned by progress (closed, current, open, not yet);
 *   4. a travelling light that runs the whole displayed route.
 *
 * The light is one continuous path through every destination on this page of the
 * world, dashed with a period that exactly matches the animation's offset, so it
 * repeats without a visible reset. It is CSS on an SVG, so pausing costs nothing
 * and the static state still shows the path, its tones and a settled highlight.
 *
 * Decoration only: `aria-hidden`, no pointer events, and never a gate — every
 * word a pathway could imply is already said by the destination controls.
 */

const TONE = {
  completed: { width: 2.2, opacity: 0.62, glow: 0, dotted: false },
  current: { width: 3.2, opacity: 1, glow: 0.24, dotted: false },
  available: { width: 2.6, opacity: 0.8, glow: 0.08, dotted: false },
  future: { width: 2, opacity: 0.36, glow: 0, dotted: true },
};

const FOUNDATION = "#0b1220";
const DASH = "18 240";

export default function LivingPathLayer({
  template,
  slots,
  state,
  selectedKey,
  recommendedKey,
  motionOn = true,
}) {
  const segments = useMemo(
    () => pathSegments(template, slots, state, recommendedKey, selectedKey),
    [template, slots, state, recommendedKey, selectedKey]
  );

  const routeD = useMemo(() => {
    if (!template || !slots || slots.length < 2) return "";
    return toPathD(fullRoute(template, slots), template.width, template.height);
  }, [template, slots]);

  if (!template || !segments.length) return null;

  const core = template.path?.core || "#f4e7c8";
  const glow = template.path?.glow || "#a8935f";

  return (
    <svg
      aria-hidden
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${template.width} ${template.height}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* 1 · foundation: what keeps the path visible on bright or complex artwork */}
      {segments.map((segment) => (
        <path
          key={`f-${segment.key}`}
          d={segment.d}
          fill="none"
          stroke={FOUNDATION}
          strokeOpacity={segment.tone === "future" ? 0.22 : 0.4}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}

      {/* 2 · glow: only where the route is emphasised */}
      {segments.map((segment) => {
        const tone = TONE[segment.tone] || TONE.available;
        if (!tone.glow) return null;
        return (
          <path
            key={`g-${segment.key}`}
            d={segment.d}
            fill="none"
            stroke={glow}
            strokeOpacity={tone.glow}
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        );
      })}

      {/* 3 · the primary pathway, toned by progress */}
      {segments.map((segment) => {
        const tone = TONE[segment.tone] || TONE.available;
        const width = segment.selected ? tone.width + 0.6 : tone.width;
        return (
          <path
            key={segment.key}
            d={segment.d}
            fill="none"
            stroke={core}
            strokeOpacity={Math.min(1, segment.selected ? tone.opacity + 0.1 : tone.opacity)}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={tone.dotted ? "2 8" : undefined}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}

      {/* 4 · the travelling light, running the complete displayed route */}
      {routeD && (
        <path
          d={routeD}
          fill="none"
          stroke={core}
          strokeOpacity={motionOn ? 0.95 : 0.42}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={DASH}
          className={motionOn ? "lj-flow" : undefined}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
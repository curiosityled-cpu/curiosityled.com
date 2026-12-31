import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import PathTraveler from "@/components/living-journey/PathTraveler";
import { pathSegments, routeBetween, spineFor, toPathD } from "@/lib/living-journey/livingPath";

/**
 * The Living Path layer.
 *
 * One SVG registered to the artwork's own coordinate system — the same viewBox as
 * the image's native pixels — so every route stays exactly on its ribbon, corridor
 * or trail at any rendered size. It draws the routes between the chapters that are
 * actually placed on this page of the world, in the journey's own order.
 *
 * Decoration only: it is `aria-hidden` and takes no pointer events. Everything a
 * pathway communicates is already said by the destination controls and the panel.
 */

const TONE = {
  completed: { width: 3.2, core: 0.7, glow: 0.22, dotted: false },
  current: { width: 4.2, core: 0.92, glow: 0.4, dotted: false },
  available: { width: 3.4, core: 0.78, glow: 0.28, dotted: false },
  future: { width: 3, core: 0.45, glow: 0.17, dotted: true },
};

export default function LivingPathLayer({
  template,
  slots,
  state,
  selectedKey,
  recommendedKey,
  animate = true,
  paused = false,
}) {
  const reduceMotion = useReducedMotion();

  const segments = useMemo(
    () => pathSegments(template, slots, state, recommendedKey, selectedKey),
    [template, slots, state, recommendedKey, selectedKey]
  );

  /**
   * The whole placed route as one path, so the travelling highlight can run the
   * length of the pathway — from the first destination through to the last —
   * rather than restarting on every segment. It follows the same authored spine,
   * so it bends with the terrain.
   */
  const fullD = useMemo(() => {
    if (!template || !slots || slots.length < 2) return "";
    const spine = spineFor(template);
    if (spine.length < 2) return "";
    return toPathD(
      routeBetween(template, spine, slots[0].slot, slots[slots.length - 1].slot),
      template.width,
      template.height
    );
  }, [template, slots]);

  if (!template || !segments.length) return null;

  const core = template.path?.core || "#f4e7c8";
  const glow = template.path?.glow || "#a8935f";
  const shouldAnimate = animate && !reduceMotion;

  return (
    <svg
      aria-hidden
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${template.width} ${template.height}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {segments.map((segment, index) => {
        const tone = TONE[segment.tone] || TONE.available;
        const width = segment.selected ? tone.width + 0.9 : tone.width;
        const coreOpacity = Math.min(1, segment.selected ? tone.core + 0.2 : tone.core);
        const delay = 0.18 + index * 0.07;

        return (
          <g key={segment.key}>
            <motion.path
              d={segment.d}
              fill="none"
              stroke={glow}
              strokeWidth={width * 3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={shouldAnimate ? { opacity: 0 } : false}
              animate={{ opacity: tone.glow + (segment.selected ? 0.1 : 0) }}
              transition={{ duration: 0.55, delay, ease: "easeOut" }}
            />

            <motion.path
              d={segment.d}
              fill="none"
              stroke={core}
              strokeWidth={width}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={tone.dotted ? "3 9" : undefined}
              initial={shouldAnimate && !tone.dotted ? { pathLength: 0, opacity: 0 } : shouldAnimate ? { opacity: 0 } : false}
              animate={
                shouldAnimate && !tone.dotted
                  ? { pathLength: 1, opacity: coreOpacity }
                  : { opacity: coreOpacity }
              }
              transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* The route into the recommendation reads as flowing, very slowly. */}
            {segment.tone === "current" && !reduceMotion && (
              <motion.path
                d={segment.d}
                fill="none"
                stroke={core}
                strokeWidth={width * 1.15}
                strokeLinecap="round"
                strokeDasharray="10 26"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.32, strokeDashoffset: [0, -36] }}
                transition={{
                  opacity: { duration: 0.6, delay: delay + 0.3 },
                  strokeDashoffset: { duration: 11, repeat: Infinity, ease: "linear" },
                }}
              />
            )}
          </g>
        );
      })}

      {/* The ambient highlight, once, along the whole pathway. */}
      {shouldAnimate && <PathTraveler d={fullD} color={core} width={4.2} duration={9} paused={paused} />}
    </svg>
  );
}
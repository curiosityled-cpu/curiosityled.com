import React, { useMemo } from "react";
import { motion } from "framer-motion";
import PathTraveler from "@/components/living-journey/PathTraveler";
import { spineFor, toPathD } from "@/lib/living-journey/livingPath";

/**
 * The theme's authored pathway, drawn across the chapter's own frame.
 *
 * It is the same ribbon the overview showed, not a line invented for the chapter:
 * the road, corridor or trail the artwork actually contains, seen from inside the
 * place. Because it is terrain rather than sequence, it never implies that one
 * activity leads to another — the stops stay independent of it.
 *
 * It sits behind the markers, is `aria-hidden`, and takes no pointer events.
 *
 * When the pointer is over one of the stops, `highlightD` carries the route from
 * the start of the place's pathway up to that stop: it draws itself in, so moving
 * across the map reads as walking the route to each activity in turn.
 */
export default function ChapterPathTrace({
  template,
  paused = false,
  highlightD = "",
  highlightKey = null,
}) {
  const d = useMemo(() => {
    const spine = spineFor(template);
    if (!template?.image || spine.length < 2) return "";
    return toPathD(spine, template.width, template.height);
  }, [template]);

  if (!d) return null;

  const core = template.path?.core || "#f4e7c8";
  const glow = template.path?.glow || "#a8935f";

  return (
    <svg
      aria-hidden
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${template.width} ${template.height}`}
      preserveAspectRatio="none"
    >
      <path d={d} fill="none" stroke={glow} strokeWidth={16} strokeLinecap="round" opacity={0.28} />
      <path d={d} fill="none" stroke={core} strokeWidth={3.6} strokeLinecap="round" opacity={0.55} />

      {highlightD && (
        <g key={highlightKey || "trace"}>
          <path
            d={highlightD}
            fill="none"
            stroke={glow}
            strokeWidth={26}
            strokeLinecap="round"
            opacity={0.34}
          />
          <motion.path
            d={highlightD}
            fill="none"
            stroke={core}
            strokeWidth={5.5}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </g>
      )}

      {!paused && <PathTraveler d={d} color={core} width={5} duration={11} />}
    </svg>
  );
}
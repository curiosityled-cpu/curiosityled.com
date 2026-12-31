import React, { useMemo } from "react";
import PathTraveler from "@/components/living-journey/PathTraveler";
import { spineFor, toPathD } from "@/lib/living-journey/livingPath";

/**
 * The theme's authored pathway, drawn across the chapter's own frame.
 *
 * It is the same ribbon the overview showed, not a line invented for the chapter:
 * the road, corridor or trail the artwork actually contains, seen from inside the
 * place. Because it is terrain rather than sequence, it never implies that one
 * activity leads to another — the pins stay independent of it.
 *
 * It sits behind the markers, is `aria-hidden`, and takes no pointer events.
 */
export default function ChapterPathTrace({ template, paused = false }) {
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
      <path d={d} fill="none" stroke={glow} strokeWidth={10} strokeLinecap="round" opacity={0.14} />
      <path d={d} fill="none" stroke={core} strokeWidth={2.4} strokeLinecap="round" opacity={0.26} />
      {!paused && <PathTraveler d={d} color={core} width={3.6} duration={12} />}
    </svg>
  );
}
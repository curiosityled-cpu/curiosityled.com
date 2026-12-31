import React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The learner's own control over movement in the world.
 *
 * Pausing never hides the path, its progress tones or the Wayfinder ring — it
 * only stops the travelling light and the halo, which is exactly what the static
 * treatment is designed to carry on its own. When the operating system asks for
 * reduced motion the control says so and stays disabled rather than pretending
 * to work.
 *
 * Readability: white on a near-opaque dark scrim, so the label keeps its contrast
 * over bright terrain as well as dark. Disabling dims the whole control with
 * opacity, which would drag white text back down towards the artwork, so the
 * reduced-motion state is expressed by the label and a solid fill instead.
 */
export default function MotionToggle({ active, reduced, onToggle, className }) {
  const label = reduced
    ? "Motion is off because reduced motion is enabled"
    : active
      ? "Pause path animation"
      : "Play path animation";

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={reduced}
      aria-pressed={!active}
      aria-label={label}
      title={label}
      className={cn(
        "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-white/35 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.11em] text-white shadow-[0_6px_16px_-8px_rgba(2,6,23,0.9)] backdrop-blur-sm transition-colors",
        reduced ? "cursor-default bg-slate-950/90" : "bg-slate-950/80 hover:bg-slate-950",
        className
      )}
    >
      {active ? <Pause className="h-3 w-3" aria-hidden /> : <Play className="h-3 w-3" aria-hidden />}
      Motion
    </button>
  );
}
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
        "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/55 px-2.5 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-white/85 backdrop-blur-sm transition-colors",
        reduced ? "opacity-60" : "hover:bg-slate-950/75 hover:text-white",
        className
      )}
    >
      {active ? <Pause className="h-3 w-3" aria-hidden /> : <Play className="h-3 w-3" aria-hidden />}
      Motion
    </button>
  );
}
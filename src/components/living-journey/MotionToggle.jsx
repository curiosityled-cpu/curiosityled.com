import React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleMotionPaused, useMotionPaused } from "@/lib/living-journey/motion";

/**
 * The learner's switch for continuous movement.
 *
 * One control, one remembered state: pausing the pathway in the overview keeps it
 * paused in every chapter, and the switch never affects static guidance — the
 * routes, the recommendation and the direction indicators all stay drawn.
 */
export default function MotionToggle({ tone = "dark", className }) {
  const paused = useMotionPaused();

  return (
    <button
      type="button"
      onClick={toggleMotionPaused}
      aria-pressed={paused}
      title={paused ? "Resume the moving pathway" : "Pause the moving pathway"}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[10.5px] font-bold transition-colors",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        tone === "dark"
          ? "border border-white/20 bg-slate-950/55 text-white/85 backdrop-blur hover:bg-slate-950/75"
          : "border border-border bg-card text-muted-foreground hover:text-foreground",
        className
      )}
    >
      {paused ? <Play className="h-3 w-3" aria-hidden /> : <Pause className="h-3 w-3" aria-hidden />}
      {paused ? "Resume motion" : "Pause motion"}
    </button>
  );
}
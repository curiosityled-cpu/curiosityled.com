import React from "react";
import { cn } from "@/lib/utils";

/**
 * A review's stages as a thin segmented bar: filled for finished stages, half
 * for the one it is working on, empty for those still ahead. The current
 * stage is named underneath so the bar never has to be decoded.
 */
export default function ReviewStageTrack({ stages = [], className }) {
  const current = stages.find((stage) => stage.state === "current");
  const done = stages.filter((stage) => stage.done).length;

  return (
    <div className={className}>
      <div className="flex items-center gap-1">
        {stages.map((stage) => (
          <span
            key={stage.id}
            title={`${stage.label} — ${stage.state}`}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              stage.state === "done"
                ? "bg-[var(--ld-accent)]"
                : stage.state === "current"
                ? "bg-[var(--ld-accent)]/40"
                : "bg-[var(--ld-border)]"
            )}
          />
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[var(--ld-muted)]">
        <span className="truncate">{current ? current.label : "Complete"}</span>
        <span className="flex-shrink-0 tabular-nums">
          {done}/{stages.length} stages
        </span>
      </div>
    </div>
  );
}
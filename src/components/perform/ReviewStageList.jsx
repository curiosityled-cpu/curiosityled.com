import React from "react";
import { Check, Circle, Dot } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The stages of one review, spelled out — used in the detail panel. Styled with
 * theme tokens because the panel is portaled out of the Lead canvas.
 */
export default function ReviewStageList({ stages = [] }) {
  return (
    <ol className="space-y-1.5">
      {stages.map((stage) => (
        <li key={stage.id} className="flex items-center gap-2 text-xs">
          <span
            className={cn(
              "flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border",
              stage.state === "done"
                ? "border-[#0202ff] bg-[#0202ff] text-white"
                : stage.state === "current"
                ? "border-[#0202ff] text-[#0202ff]"
                : "border-border text-muted-foreground"
            )}
          >
            {stage.state === "done" ? (
              <Check className="h-2.5 w-2.5" />
            ) : stage.state === "current" ? (
              <Dot className="h-3.5 w-3.5" />
            ) : (
              <Circle className="h-1.5 w-1.5" />
            )}
          </span>
          <span
            className={cn(
              "flex-1",
              stage.state === "upcoming" ? "text-muted-foreground" : "font-medium text-foreground"
            )}
          >
            {stage.label}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {stage.state === "done" ? "Done" : stage.state === "current" ? "Now" : "Ahead"}
          </span>
        </li>
      ))}
    </ol>
  );
}
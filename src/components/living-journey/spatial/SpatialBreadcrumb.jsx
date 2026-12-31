import React from "react";
import { ChevronRight, Home } from "lucide-react";

/**
 * Where the learner is, in three words: the journey world, the environment, and
 * the area of it they are standing in. The first is a control, so there is always
 * one obvious way back out of any depth — a learner can never be trapped inside an
 * environment with no way to the top.
 */
export default function SpatialBreadcrumb({ environmentLabel, zoneLabel, position, onOverview }) {
  return (
    <nav aria-label="Where you are" className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] font-semibold">
      <button
        type="button"
        onClick={onOverview}
        className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5" /> Journey world
      </button>
      <ChevronRight aria-hidden className="h-3 w-3 shrink-0 text-muted-foreground/70" />
      <span className="truncate text-foreground">{environmentLabel}</span>
      {zoneLabel && (
        <>
          <ChevronRight aria-hidden className="h-3 w-3 shrink-0 text-muted-foreground/70" />
          <span className="truncate text-muted-foreground">{zoneLabel}</span>
          {position && (
            <span className="shrink-0 tabular-nums text-muted-foreground/70">{position}</span>
          )}
        </>
      )}
    </nav>
  );
}
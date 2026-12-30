import React from "react";

/**
 * The chart's three regions, read as a legend down the left of the map: what is
 * built, the one chapter asking for you, and what the year still holds.
 *
 * The counts come from the derived journey, so a region never claims more than
 * the data behind it.
 */
export default function AtlasRegions({ derived }) {
  const { progress, rows } = derived;
  const locked = rows.filter((row) => row.status === "locked").length;
  const ahead = rows.filter((row) => row.status === "locked" || row.status === "empty").length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-600">
          Behind you
        </p>
        <p className="mt-1 text-sm font-semibold text-foreground">What you have already built</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
          {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
        </p>
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0202ff]">
          Where you are
        </p>
        <p className="mt-1 text-sm font-semibold text-foreground">
          The chapter asking for you now
        </p>
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          On the horizon
        </p>
        <p className="mt-1 text-sm font-semibold text-foreground">What the year still holds</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {ahead} {ahead === 1 ? "milestone" : "milestones"}
          {locked > 0 ? ` · ${locked} not open yet` : ""}
        </p>
      </div>
    </div>
  );
}
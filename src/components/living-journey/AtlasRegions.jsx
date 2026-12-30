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
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600">
          Behind you
        </span>
        <b className="text-[15px] font-semibold tracking-tight text-foreground">
          What you have already built
        </b>
        <span className="max-w-[230px] text-[12px] leading-relaxed text-muted-foreground">
          {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
          {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0202ff]">
          Where you are
        </span>
        <b className="text-[15px] font-semibold tracking-tight text-foreground">
          The chapter asking for you now
        </b>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          On the horizon
        </span>
        <b className="text-[15px] font-semibold tracking-tight text-foreground">
          What the year still holds
        </b>
        <span className="max-w-[230px] text-[12px] leading-relaxed text-muted-foreground">
          {ahead} {ahead === 1 ? "milestone" : "milestones"}
          {locked > 0 ? ` · ${locked} not open yet` : ""}
        </span>
      </div>
    </div>
  );
}
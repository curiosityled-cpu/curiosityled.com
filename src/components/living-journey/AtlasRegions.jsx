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
      <div className="flex flex-col gap-1 text-[10px] uppercase tracking-[0.3em] text-[#B4E0D5]">
        <span>Behind you</span>
        <b className="text-[17px] font-light normal-case tracking-[0.08em] text-[#D8E4E8]">
          What you have already built
        </b>
        <span className="max-w-[230px] text-[11px] normal-case tracking-[0.05em] text-[#9fb0b8]">
          {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
          {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
        </span>
      </div>

      <div className="flex flex-col gap-1 text-[10px] uppercase tracking-[0.3em] text-[#F4B88E]">
        <span>Where you are</span>
        <b className="text-[17px] font-light normal-case tracking-[0.08em] text-[#D8E4E8]">
          The chapter asking for you now
        </b>
      </div>

      <div className="flex flex-col gap-1 text-[10px] uppercase tracking-[0.3em] text-[#9fb0b8]">
        <span>On the horizon</span>
        <b className="text-[17px] font-light normal-case tracking-[0.08em] text-[#D8E4E8]">
          What the year still holds
        </b>
        <span className="max-w-[230px] text-[11px] normal-case tracking-[0.05em] text-[#9fb0b8]">
          {ahead} {ahead === 1 ? "milestone" : "milestones"}
          {locked > 0 ? ` · ${locked} not open yet` : ""}
        </span>
      </div>
    </div>
  );
}
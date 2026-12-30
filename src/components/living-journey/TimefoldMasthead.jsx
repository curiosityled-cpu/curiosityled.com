import React from "react";
import { Compass } from "lucide-react";
import { ProgressBar } from "@/components/living-journey/MissionBadges";

/**
 * The Timefold's opening: whose year this is, and how much of it is already
 * behind them. One progress figure, stated once — no counters to scan.
 */
export default function TimefoldMasthead({ fixture, derived }) {
  const { journey } = fixture;
  const { progress } = derived;

  return (
    <header className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-6 sm:pt-7">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
        <Compass className="h-3 w-3" /> Timefold
      </p>

      <h1 className="mt-2 max-w-[26ch] text-[29px] font-extrabold leading-[1.06] tracking-tight sm:text-[38px]">
        {journey.title}
      </h1>
      <p className="mt-2 max-w-[54ch] text-[13.5px] leading-relaxed text-muted-foreground">
        {journey.objective}
      </p>

      <div className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-3 border-t border-border pt-3">
        <div className="min-w-[15rem] flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Journey progress
            </p>
            <p className="text-[11px] font-bold tabular-nums text-muted-foreground">{progress.percent}%</p>
          </div>
          <ProgressBar
            value={progress.percent}
            className="mt-2 h-1"
            tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
          />
          <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">
            {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
            {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
          </p>
        </div>

        <p className="text-[11px] font-medium leading-snug text-muted-foreground">
          {journey.audience}
          <span className="mx-1.5 opacity-40">·</span>
          {journey.durationLabel}
        </p>
      </div>
    </header>
  );
}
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
    <header className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 sm:pt-5">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
        <Compass className="h-3 w-3" /> Timefold
      </p>

      <h1 className="mt-1.5 max-w-[30ch] text-[26px] font-extrabold leading-[1.06] tracking-tight sm:text-[33px]">
        {journey.title}
      </h1>
      <p className="mt-1.5 max-w-[68ch] text-[13px] leading-relaxed text-muted-foreground">
        {journey.objective}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-3">
        <div className="flex min-w-[13rem] flex-1 items-center gap-2.5">
          <p className="whitespace-nowrap text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Journey progress
          </p>
          <ProgressBar
            value={progress.percent}
            className="h-1 flex-1"
            tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
          />
          <p className="w-8 shrink-0 text-right text-[11px] font-bold tabular-nums text-muted-foreground">
            {progress.percent}%
          </p>
        </div>

        <p className="text-[11px] font-semibold leading-snug text-muted-foreground">
          {progress.requiredCompleted} of {progress.requiredTotal} required
          <span className="mx-1.5 opacity-40">·</span>
          {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
        </p>

        <p className="text-[11px] font-medium leading-snug text-muted-foreground">
          {journey.audience}
          <span className="mx-1.5 opacity-40">·</span>
          {journey.durationLabel}
        </p>
      </div>
    </header>
  );
}
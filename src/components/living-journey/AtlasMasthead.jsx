import React from "react";
import { Compass } from "lucide-react";

/**
 * The Atlas masthead — whose year this is, and how much of it is already behind
 * them. One progress figure, stated once, as a map legend rather than a dashboard.
 */
export default function AtlasMasthead({ fixture, derived }) {
  const { journey } = fixture;
  const { progress } = derived;

  return (
    <header>
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        <Compass className="h-3.5 w-3.5 text-[#0202ff]" aria-hidden />
        Journey map
      </p>

      <h1 className="mt-1.5 text-2xl tracking-tight">{journey.title}</h1>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        {journey.objective}
      </p>

      <div className="mt-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Journey progress
          </p>
          <p className="text-sm font-extrabold tabular-nums text-foreground">{progress.percent}%</p>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-[#0202ff]"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>
            {progress.requiredCompleted} of {progress.requiredTotal} required activities complete
          </span>
          <span aria-hidden>·</span>
          <span>
            {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
          </span>
          <span className="ml-auto font-medium text-foreground/70">
            {journey.audience} · {journey.durationLabel}
          </span>
        </div>
      </div>
    </header>
  );
}
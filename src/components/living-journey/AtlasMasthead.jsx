import React from "react";

/**
 * The Atlas masthead — whose year this is, and how much of it is already behind
 * them. One progress figure, stated once, as a map legend rather than a dashboard.
 */
export default function AtlasMasthead({ fixture, derived }) {
  const { journey } = fixture;
  const { progress } = derived;

  return (
    <header className="lj-atlas-rise" style={{ animationDelay: "0.1s" }}>
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#0202ff]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2 5-5 2 2-5z" />
        </svg>
        Timefold
      </p>

      <h1 className="mt-3 max-w-[640px] text-[40px] font-extrabold leading-[1.08] tracking-tight text-foreground">
        {journey.title}
      </h1>
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-muted-foreground">
        {journey.objective}
      </p>

      <div className="mt-7 flex max-w-[820px] flex-wrap items-end gap-x-10 gap-y-4 border-t border-border pt-5">
        <div className="min-w-[240px] flex-1">
          <div className="flex justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <span>Journey progress</span>
            <span>{progress.percent}%</span>
          </div>
          <div className="relative mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <i
              className="absolute left-0 top-0 h-1.5 rounded-full bg-[#0202ff]"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">
            {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
            {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
          </p>
        </div>

        <p className="text-[12px] font-medium leading-relaxed text-muted-foreground">
          {journey.audience}
          <span className="mx-1.5 text-border">·</span>
          {journey.durationLabel}
        </p>
      </div>
    </header>
  );
}
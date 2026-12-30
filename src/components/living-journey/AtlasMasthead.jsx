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
      <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#B4E0D5]">
        <svg viewBox="0 0 24 24" fill="none" stroke="#B4E0D5" strokeWidth="1.5" className="h-3 w-3" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2 5-5 2 2-5z" />
        </svg>
        Timefold
      </p>

      <h1 className="mt-3.5 max-w-[640px] text-[46px] font-extralight leading-[1.1] tracking-[0.06em] text-[#D8E4E8]">
        {journey.title}
      </h1>
      <p className="mt-3.5 max-w-[520px] text-[14px] leading-[1.6] tracking-[0.04em] text-[#9fb0b8]">
        {journey.objective}
      </p>

      <div className="mt-6 flex max-w-[760px] flex-wrap items-end gap-x-10 gap-y-4 border-t border-[#2a3347] pt-4">
        <div className="min-w-[240px] flex-1">
          <div className="flex justify-between text-[10px] uppercase tracking-[0.24em] text-[#9fb0b8]">
            <span>Journey progress</span>
            <span>{progress.percent}%</span>
          </div>
          <div className="relative mt-2.5 h-[2px] bg-[#2a3347]">
            <i
              className="absolute left-0 top-0 h-[2px] bg-[#B4E0D5] shadow-[0_0_8px_#B4E0D5]"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <p className="mt-2.5 text-[11px] leading-[1.5] tracking-[0.06em] text-[#9fb0b8]">
            {progress.requiredCompleted} of {progress.requiredTotal} required activities complete ·{" "}
            {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
          </p>
        </div>

        <p className="text-[11px] leading-[1.5] tracking-[0.1em] text-[#9fb0b8]">
          {journey.audience}
          <span className="mx-1.5 opacity-40">·</span>
          {journey.durationLabel}
        </p>
      </div>
    </header>
  );
}
import React from "react";
import { Compass, LayoutList, Map } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/living-journey/MissionBadges";

/**
 * The compact opening: whose year this is, how much of it is behind them, and the
 * one control that switches between the world and the equivalent list.
 *
 * Deliberately short — the world is what the learner came for, so this states the
 * journey once and gets out of the way.
 */
export default function JourneyMasthead({ fixture, derived, mode, onModeChange, canShowWorld, themeLabel }) {
  const journey = fixture.journey;
  const progress = derived.progress;

  return (
    <header className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6 sm:pt-5">
      {/* Stacked until there is room for two columns. At tablet widths the
          title and the progress block used to share a row that was too narrow
          for either, which broke the heading into one word per line. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-6">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            <Compass className="h-3 w-3" /> Living Atlas
            {themeLabel && (
              <>
                <span className="opacity-40">·</span>
                <span className="normal-case tracking-normal">{themeLabel}</span>
              </>
            )}
          </p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-[1.08] tracking-tight sm:text-[31px]">
            {journey.title}
          </h1>
          <p className="mt-1 max-w-[64ch] text-[12.5px] leading-relaxed text-muted-foreground">
            {journey.objective}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <div className="min-w-[13rem]">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Required activities
              </p>
              <p className="text-[11px] font-bold tabular-nums text-muted-foreground">{progress.percent}%</p>
            </div>
            <ProgressBar
              value={progress.percent}
              className="mt-1.5 h-1"
              tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
            />
            <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
              {progress.requiredCompleted} of {progress.requiredTotal} complete
              <span className="mx-1.5 opacity-40">·</span>
              {progress.chaptersComplete} of {progress.chaptersTotal} chapters closed
            </p>
          </div>

          {canShowWorld && (
            <div
              className="flex items-center rounded-lg border border-border bg-card p-0.5"
              role="group"
              aria-label="Journey view"
            >
              <button
                type="button"
                onClick={() => onModeChange("world")}
                aria-pressed={mode === "world"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                  mode === "world"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Map className="h-3.5 w-3.5" /> World
              </button>
              <button
                type="button"
                onClick={() => onModeChange("list")}
                aria-pressed={mode === "list"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                  mode === "list"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutList className="h-3.5 w-3.5" /> List
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
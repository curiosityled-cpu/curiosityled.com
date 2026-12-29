import React from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EXPEDITION_BACKDROP } from "@/lib/journeyLevels";
import JourneyRoad from "./JourneyRoad";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

const NAV =
  "inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[var(--pf-surface)]";

/**
 * One level of the journey, on its own page: the ground it crosses, what the
 * milestone is for, and only that milestone's steps. Moving on is a deliberate
 * choice — the next level, the one before it, or back to the map.
 */
export default function JourneyLevelPage({
  level,
  levelCount = 0,
  prevLevel,
  nextLevel,
  progressMap = {},
  lockedKeys,
  nextKey,
  lastVisitedKey,
  onSelectStep,
  onOpenMap,
  onOpenLevel,
}) {
  const { tint } = level;

  return (
    <div className="journey-rise">
      {/* The level's ground */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] shadow-sm">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: `linear-gradient(150deg, ${tint.from} 0%, ${tint.to} 100%)` }}
        />
        <img
          aria-hidden
          src={EXPEDITION_BACKDROP}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div aria-hidden className="absolute inset-0 hidden bg-[#141d23]/85 dark:block" />

        <div className="relative p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenMap}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-[11px] font-bold text-[#172832] backdrop-blur transition-colors hover:bg-white/95 dark:bg-white/10 dark:text-white/90 dark:hover:bg-white/20",
                FOCUS
              )}
            >
              <MapIcon className="h-3.5 w-3.5" /> Level map
            </button>
            <span className="rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#172832]/70 backdrop-blur dark:bg-white/10 dark:text-white/70">
              Level {level.numeral} of {levelCount}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="min-w-0">
              {level.range && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#172832]/60 dark:text-white/60">
                  {level.range}
                </p>
              )}
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#172832] dark:text-white">
                {level.label}
              </h2>
              {level.summary && (
                <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-[#172832]/75 dark:text-white/70">
                  {level.summary}
                </p>
              )}
            </div>

            <div className="hidden flex-shrink-0 text-right sm:block">
              <p
                className="text-[28px] font-black leading-none tabular-nums"
                style={{ color: level.finished ? "#10b981" : tint.accent }}
              >
                {level.percent}%
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#172832]/60 dark:text-white/60">
                {level.done}/{level.total} steps
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/55 dark:bg-white/15">
              <span
                className="block h-full rounded-full transition-all duration-700"
                style={{
                  width: `${level.percent}%`,
                  background: level.finished ? "#10b981" : tint.accent,
                }}
              />
            </span>
            {level.finished && (
              <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                <CheckCircle2 className="h-3 w-3" /> Cleared
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Only this level's steps */}
      {level.locked ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-8 text-center">
          <Lock className="mx-auto mb-2.5 h-8 w-8 text-[var(--pf-muted)]/50" />
          <p className="text-sm font-bold text-[var(--pf-text)]">This level is still locked</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--pf-muted)]">
            {prevLevel
              ? `Finish “${prevLevel.label}” and this ground opens by itself.`
              : "Complete the earlier steps and this ground opens by itself."}
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <JourneyRoad
            steps={level.steps}
            progressMap={progressMap}
            lockedKeys={lockedKeys}
            nextKey={nextKey}
            lastVisitedKey={lastVisitedKey}
            onSelect={(step) => onSelectStep?.(step.key)}
          />
        </div>
      )}

      {/* Moving on */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pf-soft-border)] pt-4">
        <button
          type="button"
          onClick={() => prevLevel && onOpenLevel?.(prevLevel)}
          disabled={!prevLevel}
          className={cn(NAV, FOCUS)}
        >
          <ChevronLeft className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">
            {prevLevel ? `Level ${prevLevel.numeral} · ${prevLevel.label}` : "Start of the journey"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => nextLevel && onOpenLevel?.(nextLevel)}
          disabled={!nextLevel}
          className={cn(NAV, FOCUS)}
        >
          <span className="truncate">
            {nextLevel ? `Level ${nextLevel.numeral} · ${nextLevel.label}` : "End of the journey"}
          </span>
          <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
        </button>
      </div>
    </div>
  );
}
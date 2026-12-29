import React, { useMemo } from "react";
import { CheckCircle2, Flag, Lock, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepIsDone } from "@/lib/journeyProgress";
import { buildRoad, roadPath, ROAD_WIDTH } from "@/lib/journeyRoad";
import { stepStyle } from "@/lib/journeyStepStyle";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

/** The medallion that sits on the road. */
function RoadStop({ step, lane, centerY, done, locked, isNext, isLastVisited, onSelect, stacked }) {
  const style = stepStyle(step.kind);
  const Icon = style.icon;

  return (
    <button
      type="button"
      onClick={() => !locked && onSelect?.(step)}
      disabled={locked}
      aria-label={`${step.title}${done ? " — complete" : locked ? " — locked" : ""}`}
      style={stacked ? undefined : { left: `${lane}%`, top: centerY }}
      className={cn(
        "grid place-items-center rounded-full border-2 transition-transform",
        stacked
          ? "relative z-10 mt-0.5 h-9 w-9 flex-shrink-0"
          : "absolute z-20 h-12 w-12 -translate-x-1/2 -translate-y-1/2",
        done && "border-emerald-500 bg-emerald-500 text-white",
        !done && locked && "border-dashed border-[var(--pf-soft-border)] bg-[var(--pf-soft)] text-[var(--pf-muted)]",
        !done && !locked && isNext && "border-[#0202ff] bg-[#0202ff] text-white shadow-[0_0_0_8px_rgba(2,2,255,0.12)]",
        !done && !locked && !isNext && cn("bg-[var(--pf-surface)] text-[var(--pf-text)]", style.ring),
        !locked && "hover:scale-105",
        FOCUS
      )}
    >
      {done ? (
        <CheckCircle2 className={stacked ? "h-4 w-4" : "h-5 w-5"} />
      ) : locked ? (
        <Lock className={stacked ? "h-3.5 w-3.5" : "h-4 w-4"} />
      ) : (
        <Icon className={stacked ? "h-4 w-4" : "h-5 w-5"} />
      )}
      {isLastVisited && !done && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--pf-surface)] bg-[var(--pf-accent)]"
        />
      )}
    </button>
  );
}

/** The label beside the road, on whichever side has room. */
function RoadCard({ step, lane, centerY, done, locked, isNext, onSelect, stacked }) {
  const style = stepStyle(step.kind);
  const toRight = lane < 50;

  return (
    <button
      type="button"
      onClick={() => !locked && onSelect?.(step)}
      disabled={locked}
      style={
        stacked
          ? undefined
          : toRight
          ? { left: `calc(${lane}% + 42px)`, top: centerY }
          : { right: `calc(${100 - lane}% + 42px)`, top: centerY }
      }
      className={cn(
        "rounded-2xl border bg-[var(--pf-surface)] p-3 text-left transition-all",
        stacked ? "relative min-w-0 flex-1" : "group absolute z-10 w-[272px] -translate-y-1/2",
        locked
          ? "border-dashed border-[var(--pf-soft-border)] opacity-70"
          : isNext
          ? "border-[#0202ff]/35 shadow-[0_8px_22px_rgba(2,2,255,0.12)]"
          : "border-[var(--pf-border)] hover:border-[var(--pf-soft-border)] hover:shadow-[0_8px_22px_rgba(23,40,50,0.09)]",
        !locked && FOCUS
      )}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            style.soft
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
          {style.label}
        </span>
        {step.optional && (
          <span className="rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-1.5 py-0.5 text-[10px] text-[var(--pf-muted)]">
            Optional
          </span>
        )}
        {isNext && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[10px] font-bold text-white">
            <PlayCircle className="h-2.5 w-2.5" /> Up next
          </span>
        )}
        {done && <span className="text-[10px] font-semibold text-emerald-600">Done</span>}
      </span>

      <span
        className={cn(
          "mt-1 block line-clamp-2 text-[13.5px] font-bold leading-snug",
          done ? "text-[var(--pf-muted)]" : "text-[var(--pf-text)]"
        )}
      >
        {step.title}
      </span>

      <span className="mt-0.5 block truncate text-[11px] capitalize text-[var(--pf-muted)]">
        {locked ? "Complete the earlier steps to unlock" : step.subtitle || style.label}
      </span>
    </button>
  );
}

/** A milestone marker standing across the road. */
function Landmark({ row, progressMap, className, style }) {
  const { section, steps } = row;
  const done = steps.filter((step) => stepIsDone(step, progressMap)).length;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const finished = steps.length > 0 && done === steps.length;

  return (
    <div className={cn("flex flex-col gap-1.5", className)} style={style}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3.5 py-1.5 shadow-[0_2px_10px_rgba(23,40,50,0.07)]">
        <Flag
          className={cn(
            "h-3.5 w-3.5 flex-shrink-0",
            finished ? "text-emerald-500" : "text-[var(--pf-accent)]"
          )}
        />
        <span className="text-[13px] font-extrabold tracking-tight text-[var(--pf-text)]">
          {section.label}
        </span>
        {section.range && (
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
            {section.range}
          </span>
        )}
        <span className="ml-1 flex items-center gap-1.5">
          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-[var(--pf-soft)]">
            <span
              className={cn(
                "block h-full rounded-full transition-all duration-500",
                finished ? "bg-emerald-500" : "bg-[var(--pf-accent)]"
              )}
              style={{ width: `${percent}%` }}
            />
          </span>
          <span className="text-[10px] font-bold tabular-nums text-[var(--pf-muted)]">
            {done}/{steps.length}
          </span>
        </span>
      </div>

      {section.summary && (
        <p className="max-w-[520px] px-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
          {section.summary}
        </p>
      )}
    </div>
  );
}

/**
 * The journey as a road you travel: one continuous winding route with milestone
 * landmarks across it and every step standing on the curve. The stretch already
 * walked is drawn in the accent colour, so progress changes the landscape rather
 * than only filling a bar.
 */
export default function JourneyRoad({
  steps = [],
  sections,
  progressMap = {},
  lockedKeys,
  nextKey,
  lastVisitedKey,
  onSelect,
}) {
  const { rows, points, height } = useMemo(() => buildRoad(steps, sections), [steps, sections]);

  const stepRows = useMemo(() => rows.filter((row) => row.type === "step"), [rows]);

  // Where the learner has got to: the next open step, or the last one finished.
  const walkedEnd = useMemo(() => {
    const frontier = nextKey ? stepRows.findIndex((row) => row.step.key === nextKey) : -1;
    if (frontier >= 0) return frontier;
    return stepRows.reduce(
      (acc, row, index) => (stepIsDone(row.step, progressMap) ? index : acc),
      -1
    );
  }, [stepRows, nextKey, progressMap]);

  const fullPath = useMemo(() => roadPath(points), [points]);
  const walkedPath = useMemo(() => roadPath(points, walkedEnd), [points, walkedEnd]);

  if (!stepRows.length) return null;

  const stateOf = (row) => {
    const done = stepIsDone(row.step, progressMap);
    const locked = !!lockedKeys?.has(row.step.key);
    return {
      done,
      locked,
      isNext: !done && !locked && row.step.key === nextKey,
    };
  };

  return (
    <>
      {/* ── Desktop: the road itself ── */}
      <div className="relative hidden md:block" style={{ height }}>
        <svg
          aria-hidden
          className="absolute inset-0 h-full w-full"
          viewBox={`0 0 ${ROAD_WIDTH} ${Math.max(height, 1)}`}
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d={fullPath}
            stroke="var(--pf-dash)"
            strokeWidth="13"
            strokeLinecap="round"
            opacity="0.5"
          />
          {walkedPath && (
            <path
              d={walkedPath}
              stroke="var(--pf-accent)"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.9"
              pathLength="1"
              className="journey-draw"
            />
          )}
          <path
            d={fullPath}
            stroke="var(--pf-surface)"
            strokeWidth="2.5"
            strokeDasharray="2 11"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>

        {rows.map((row) =>
          row.type === "section" ? (
            <Landmark
              key={`landmark-${row.key}`}
              row={row}
              progressMap={progressMap}
              className="absolute inset-x-0 z-10 items-center justify-center px-6 text-center"
              style={{ top: row.top, height: row.height }}
            />
          ) : null
        )}

        {stepRows.map((row) => {
          const state = stateOf(row);
          return (
            <React.Fragment key={row.key}>
              <RoadStop
                step={row.step}
                lane={row.lane}
                centerY={row.centerY}
                done={state.done}
                locked={state.locked}
                isNext={state.isNext}
                isLastVisited={row.step.key === lastVisitedKey}
                onSelect={onSelect}
              />
              <RoadCard
                step={row.step}
                lane={row.lane}
                centerY={row.centerY}
                done={state.done}
                locked={state.locked}
                isNext={state.isNext}
                onSelect={onSelect}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Phones: the same road, stood up ── */}
      <div className="relative md:hidden">
        <span
          aria-hidden
          className="absolute bottom-4 left-[17px] top-4 w-[2px] bg-[var(--pf-dash)]"
        />

        {rows.map((row) =>
          row.type === "section" ? (
            <div key={`landmark-${row.key}`} className="relative mb-2 mt-5 first:mt-0">
              <div className="ml-9">
                <Landmark row={row} progressMap={progressMap} className="items-start" />
              </div>
            </div>
          ) : (
            <div key={row.key} className="relative flex items-start gap-3 pb-2">
              <RoadStop
                step={row.step}
                done={stateOf(row).done}
                locked={stateOf(row).locked}
                isNext={stateOf(row).isNext}
                isLastVisited={row.step.key === lastVisitedKey}
                onSelect={onSelect}
                stacked
              />
              <RoadCard
                step={row.step}
                done={stateOf(row).done}
                locked={stateOf(row).locked}
                isNext={stateOf(row).isNext}
                onSelect={onSelect}
                stacked
              />
            </div>
          )
        )}
      </div>
    </>
  );
}
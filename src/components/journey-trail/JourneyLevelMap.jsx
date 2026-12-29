import React, { useMemo } from "react";
import { CheckCircle2, Compass, Flag, Lock, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { roadPath, ROAD_WIDTH } from "@/lib/journeyRoad";
import { EXPEDITION_BACKDROP, LEVEL_LANES, LEVEL_ROW_HEIGHT } from "@/lib/journeyLevels";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

/** A handful of drifting motes over the artwork — atmosphere, never information. */
const MOTES = [
  { left: 6, top: 14, size: 3, delay: 0, duration: 11 },
  { left: 18, top: 62, size: 2, delay: 1.6, duration: 9 },
  { left: 31, top: 26, size: 3, delay: 3.2, duration: 13 },
  { left: 44, top: 74, size: 2, delay: 0.8, duration: 10 },
  { left: 57, top: 18, size: 4, delay: 2.4, duration: 12 },
  { left: 69, top: 58, size: 2, delay: 4.1, duration: 9.5 },
  { left: 81, top: 34, size: 3, delay: 1.1, duration: 14 },
  { left: 92, top: 70, size: 2, delay: 3.7, duration: 10.5 },
];

function Motes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {MOTES.map((mote) => (
        <span
          key={`${mote.left}-${mote.top}`}
          className="journey-mote absolute rounded-full bg-white/80"
          style={{
            left: `${mote.left}%`,
            top: `${mote.top}%`,
            height: mote.size,
            width: mote.size,
            "--mote-duration": `${mote.duration}s`,
            "--mote-delay": `${mote.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/** The medallion standing for one level on the map. */
function LevelMedallion({ level, lane, centerY, onOpen, stacked }) {
  const { locked, finished, current, tint } = level;

  const fill = finished
    ? { background: "#10b981", borderColor: "#10b981", color: "#ffffff" }
    : current
    ? { background: tint.accent, borderColor: tint.accent, color: "#ffffff" }
    : locked
    ? undefined
    : { background: "var(--pf-surface)", borderColor: tint.accent, color: tint.accent };

  return (
    <button
      type="button"
      onClick={() => onOpen?.(level)}
      aria-label={`Level ${level.numeral}: ${level.label}${
        finished ? " — complete" : locked ? " — locked" : ""
      }`}
      style={{ ...(stacked ? {} : { left: `${lane}%`, top: centerY }), ...(fill || {}) }}
      className={cn(
        "grid place-items-center rounded-full border-2 font-extrabold tabular-nums transition-transform hover:scale-105 active:scale-95",
        stacked ? "relative z-10 h-11 w-11 flex-shrink-0" : "absolute z-20 h-14 w-14 -translate-x-1/2 -translate-y-1/2",
        locked && "border-dashed border-[var(--pf-soft-border)] bg-[var(--pf-soft)] text-[var(--pf-muted)]",
        current && !finished && "journey-beacon",
        FOCUS
      )}
    >
      {finished ? (
        <CheckCircle2 className={stacked ? "h-5 w-5" : "h-6 w-6"} />
      ) : locked ? (
        <Lock className={stacked ? "h-4 w-4" : "h-5 w-5"} />
      ) : (
        <span className={stacked ? "text-[13px]" : "text-[15px]"}>{level.numeral}</span>
      )}
    </button>
  );
}

/** The level's label, on whichever side of the road has room. */
function LevelCard({ level, lane, centerY, onOpen, stacked }) {
  const toRight = lane < 50;

  return (
    <button
      type="button"
      onClick={() => onOpen?.(level)}
      style={
        stacked
          ? undefined
          : toRight
          ? { left: `calc(${lane}% + 46px)`, top: centerY }
          : { right: `calc(${100 - lane}% + 46px)`, top: centerY }
      }
      className={cn(
        "rounded-2xl border bg-[var(--pf-surface)] p-3 text-left transition-all",
        stacked ? "relative min-w-0 flex-1" : "absolute z-10 w-[292px] -translate-y-1/2",
        level.locked
          ? "border-dashed border-[var(--pf-soft-border)]"
          : level.current
          ? "border-[#0202ff]/30 shadow-[0_10px_26px_rgba(2,2,255,0.14)]"
          : "border-[var(--pf-border)] hover:border-[var(--pf-soft-border)] hover:shadow-[0_10px_26px_rgba(23,40,50,0.12)]",
        FOCUS
      )}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        <span
          className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{
            borderColor: `${level.tint.accent}44`,
            background: `${level.tint.accent}14`,
            color: level.tint.accent,
          }}
        >
          <Flag className="h-2.5 w-2.5" />
          {level.range || level.place}
        </span>
        {level.current && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[10px] font-bold text-white">
            <PlayCircle className="h-2.5 w-2.5" /> You are here
          </span>
        )}
        {level.finished && (
          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
            Cleared
          </span>
        )}
      </span>

      <span className="mt-1 block line-clamp-2 text-[13.5px] font-bold leading-snug text-[var(--pf-text)]">
        {level.label}
      </span>

      <span className="mt-0.5 block truncate text-[11px] text-[var(--pf-muted)]">
        {level.locked
          ? "Finish the level before this one"
          : `${level.done} of ${level.total} steps · ${level.percent}%`}
      </span>

      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--pf-soft)]">
        <span
          className="block h-full rounded-full transition-all duration-500"
          style={{
            width: `${level.percent}%`,
            background: level.finished ? "#10b981" : level.tint.accent,
          }}
        />
      </span>
    </button>
  );
}

/**
 * The journey as an expedition map: one landmark per milestone, standing on a
 * route across illustrated ground. Choosing a landmark enters that level, so the
 * learner meets one stretch at a time instead of the whole path at once.
 */
export default function JourneyLevelMap({ levels = [], onOpenLevel }) {
  const { nodes, height, trail, walked } = useMemo(() => {
    const points = levels.map((level, index) => ({
      lane: LEVEL_LANES[index % LEVEL_LANES.length],
      x: LEVEL_LANES[index % LEVEL_LANES.length] * (ROAD_WIDTH / 100),
      y: index * LEVEL_ROW_HEIGHT + LEVEL_ROW_HEIGHT / 2,
    }));
    const walkedIndex = levels.reduce(
      (acc, level, index) => (level.finished ? index : acc),
      -1
    );

    return {
      nodes: points,
      height: levels.length * LEVEL_ROW_HEIGHT,
      trail: roadPath(points),
      walked: walkedIndex >= 0 ? roadPath(points, walkedIndex) : "",
    };
  }, [levels]);

  if (!levels.length) return null;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm">
      {/* The ground the expedition crosses */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <img src={EXPEDITION_BACKDROP} alt="" className="h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-white/40 to-white/70 dark:from-[#141d23]/90 dark:via-[#141d23]/85 dark:to-[#141d23]/95" />
        <Motes />
      </div>

      <div className="relative">
        <div className="flex items-center gap-2 border-b border-[var(--pf-soft-border)] px-4 py-3">
          <Compass className="h-4 w-4 flex-shrink-0 text-[var(--pf-accent)]" />
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-[var(--pf-text)]">Expedition map</p>
            <p className="text-[11px] text-[var(--pf-muted)]">
              {levels.length} {levels.length === 1 ? "level" : "levels"} · choose one to enter
            </p>
          </div>
        </div>

        {/* ── Desktop: the route across the ground ── */}
        <div className="relative hidden px-4 py-5 md:block">
          <div className="relative" style={{ height }}>
            <svg
              aria-hidden
              className="absolute inset-0 h-full w-full"
              viewBox={`0 0 ${ROAD_WIDTH} ${Math.max(height, 1)}`}
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d={trail}
                stroke="var(--pf-dash)"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.55"
              />
              {walked && (
                <path
                  d={walked}
                  stroke="var(--pf-accent)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.9"
                  pathLength="1"
                  className="journey-draw"
                />
              )}
              <path
                d={trail}
                stroke="var(--pf-surface)"
                strokeWidth="2"
                strokeDasharray="2 10"
                strokeLinecap="round"
                opacity="0.9"
              />
            </svg>

            {levels.map((level, index) => (
              <React.Fragment key={level.key}>
                <LevelMedallion
                  level={level}
                  lane={nodes[index].lane}
                  centerY={nodes[index].y}
                  onOpen={onOpenLevel}
                />
                <LevelCard
                  level={level}
                  lane={nodes[index].lane}
                  centerY={nodes[index].y}
                  onOpen={onOpenLevel}
                />
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* ── Phones: the same route, stood up ── */}
        <div className="relative px-4 py-4 md:hidden">
          <span aria-hidden className="absolute bottom-4 left-[37px] top-4 w-[2px] bg-[var(--pf-dash)]" />
          {levels.map((level) => (
            <div key={level.key} className="relative flex items-start gap-3 pb-2.5">
              <LevelMedallion level={level} onOpen={onOpenLevel} stacked />
              <LevelCard level={level} onOpen={onOpenLevel} stacked />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
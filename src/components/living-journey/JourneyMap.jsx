import React from "react";
import MapNode from "@/components/living-journey/MapNode";

/**
 * The journey map — the whole year as one continuous route rather than a list of
 * chapters.
 *
 * Every milestone is a stop on a single winding path, and the path is drawn by
 * progress: the stretch behind the learner is solid, everything ahead is dotted.
 * Each stop is a window into that chapter's own environment, cropped to the
 * ground its work sits on, so the route reads as a sequence of real places.
 *
 * The three perspectives of the Timefold survive as position: stops above you are
 * closed, the stop you are on is the recommendation, the stops below are not open
 * yet. Opening any of them — closed, open, or a read-only preview — changes
 * nothing about progress, eligibility or the recommendation.
 */
const ROW_H = 152;
const X_PCT = [34, 66];

function buildPath(points) {
  if (!points.length) return "";
  let d = `M ${points[0].x} 0 L ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const mid = (a.y + b.y) / 2;
    d += ` C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`;
  }
  return d;
}

export default function JourneyMap({ rows, state, recommendedKey, onOpenChapter, onPreviewChapter }) {
  if (!rows.length) return null;

  const height = rows.length * ROW_H;
  const points = rows.map((row, index) => ({
    x: X_PCT[index % 2] * 10,
    y: (index + 0.5) * ROW_H,
  }));

  const currentIndex = rows.findIndex((row) => row.chapter.key === recommendedKey);
  const routeAhead = buildPath(points);
  const routeTravelled = currentIndex >= 0 ? buildPath(points.slice(0, currentIndex + 1)) : "";

  return (
    <section aria-labelledby="journey-map" className="mx-auto mt-10 max-w-[1200px] px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">The route</p>
          <h2 id="journey-map" className="mt-1 text-[19px] font-extrabold tracking-tight">
            Your year, end to end
          </h2>
          <p className="mt-1 max-w-[58ch] text-[12px] leading-relaxed text-muted-foreground">
            One path, every milestone on it. The stretch behind you is drawn; the stretch ahead is
            still dotted. Each stop opens the chapter that sits there.
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] font-semibold text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="grid h-3 w-3 place-items-center rounded-full bg-emerald-500 text-white">
              <span className="block h-1 w-1 rounded-full bg-white" />
            </span>
            Closed
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#0202ff]" />
            Where you are
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-border" />
            Open
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-dashed border-border" />
            Not yet open
          </li>
        </ul>
      </div>

      <div
        className="mt-4 rounded-3xl border border-border bg-card p-3 sm:p-5"
        style={{
          backgroundImage: "radial-gradient(rgba(15,23,42,0.055) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        {/* Narrow screens: the route becomes a rail, one stop per line. */}
        <div className="relative lg:hidden">
          <span aria-hidden className="absolute bottom-8 left-7 top-8 w-px bg-border" />
          <ul className="relative space-y-1">
            {rows.map((row, index) => (
              <li key={row.chapter.key}>
                <MapNode
                  row={row}
                  index={index}
                  state={state}
                  isCurrent={row.chapter.key === recommendedKey}
                  layout="rail"
                  onOpen={onOpenChapter}
                  onPreview={onPreviewChapter}
                />
              </li>
            ))}
          </ul>
        </div>

        {/* Wide screens: the drawn route with stops swinging either side of it. */}
        <div className="relative hidden lg:block" style={{ height }}>
          <svg
            viewBox={`0 0 1000 ${height}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            <defs>
              <linearGradient id="journey-route" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#0202ff" />
              </linearGradient>
            </defs>
            <path
              d={routeAhead}
              fill="none"
              stroke="hsl(var(--border))"
              strokeWidth="2"
              strokeDasharray="5 9"
              strokeLinecap="round"
            />
            {routeTravelled && (
              <path
                d={routeTravelled}
                fill="none"
                stroke="url(#journey-route)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}
          </svg>

          {rows.map((row, index) => (
            <MapNode
              key={row.chapter.key}
              row={row}
              index={index}
              state={state}
              isCurrent={row.chapter.key === recommendedKey}
              layout="map"
              side={index % 2 === 0 ? "left" : "right"}
              style={{ top: index * ROW_H, height: ROW_H }}
              onOpen={onOpenChapter}
              onPreview={onPreviewChapter}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
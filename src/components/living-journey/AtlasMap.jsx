import React, { useState } from "react";
import AtlasRegions from "@/components/living-journey/AtlasRegions";
import AtlasNode from "@/components/living-journey/AtlasNode";
import {
  ATLAS_ANCHORS,
  ATLAS_PATH,
  pulseSegmentFor,
} from "@/lib/living-journey/atlas";

/**
 * The chart itself: one etched route, every configured chapter as a stop, and
 * the light pulse travelling only the segment that leaves the chapter the
 * journey is asking for.
 *
 * Chapters are drawn in journey order, so a stop's place on the chart is its
 * place in the year — nothing can be dropped or drawn twice.
 */
export default function AtlasMap({ rows, derived, state, onOpenChapter }) {
  const [selectedKey, setSelectedKey] = useState(null);

  const recommendedIndex = rows.findIndex((row) => row.chapter.key === derived.recommendedKey);
  const pulse = pulseSegmentFor(recommendedIndex);
  const anchor = recommendedIndex >= 0 ? ATLAS_ANCHORS[recommendedIndex] : null;
  const alsoOpen = rows.filter((row) => row.status === "available");

  return (
    <section
      aria-label="Journey map"
      className="lj-atlas-rise relative mt-7 overflow-hidden rounded-2xl border border-border bg-card p-6 lg:p-8"
      style={{
        animationDelay: "0.4s",
        backgroundImage:
          "radial-gradient(circle at 25% 12%, rgba(2,2,255,0.045), transparent 55%)",
      }}
    >
      <svg
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          d={ATLAS_PATH}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth="1.5"
          strokeDasharray="3 7"
          vectorEffect="non-scaling-stroke"
        />
        {pulse && (
          <path
            d={pulse}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="lj-atlas-pulse text-[#0202ff]"
          />
        )}
        {anchor && <circle cx={anchor[0]} cy={anchor[1]} r="0.5" fill="#0202ff" />}
      </svg>

      <div className="relative">
        <div className="lg:absolute lg:left-7 lg:top-8 lg:w-[17%]">
          <AtlasRegions derived={derived} />

          {alsoOpen.length > 0 && (
            <div className="mt-7 rounded-xl border border-border bg-muted/40 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Also open now
              </p>
              <ul className="mt-2 space-y-1.5">
                {alsoOpen.map((row) => (
                  <li key={row.chapter.key}>
                    <button
                      type="button"
                      onClick={() => onOpenChapter(row.chapter.key)}
                      className="w-full text-left text-[12.5px] leading-relaxed text-foreground transition-colors duration-200 hover:text-[#0202ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-2"
                    >
                      {row.chapter.range} · {row.chapter.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-10 lg:mt-0 lg:grid lg:grid-cols-2 lg:gap-x-[6%] lg:gap-y-12 lg:pl-[21%]">
          {rows.map((row) => (
            <AtlasNode
              key={row.chapter.key}
              row={row}
              state={state}
              isRecommended={row.chapter.key === derived.recommendedKey}
              isSelected={selectedKey === row.chapter.key}
              onSelect={() => setSelectedKey(row.chapter.key)}
              onOpen={() => onOpenChapter(row.chapter.key)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
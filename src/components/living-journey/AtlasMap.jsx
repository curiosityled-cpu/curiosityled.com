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
      className="lj-atlas-rise relative mt-6 overflow-hidden rounded-[28px] border border-[#2a3347] p-6 backdrop-blur-[6px] lg:p-8"
      style={{
        animationDelay: "0.4s",
        background:
          "radial-gradient(circle at 30% 30%, rgba(180,224,213,0.07), transparent 55%), rgba(20,28,44,0.72)",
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
          stroke="#3a475c"
          strokeWidth="1.2"
          strokeDasharray="3 7"
          vectorEffect="non-scaling-stroke"
        />
        {pulse && (
          <path
            d={pulse}
            fill="none"
            stroke="#B4E0D5"
            strokeWidth="2.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="lj-atlas-pulse"
          />
        )}
        {anchor && <circle cx={anchor[0]} cy={anchor[1]} r="0.5" fill="#F4B88E" />}
      </svg>

      <div className="relative">
        <div className="lg:absolute lg:left-7 lg:top-8 lg:w-[17%]">
          <AtlasRegions derived={derived} />

          {alsoOpen.length > 0 && (
            <div className="mt-7 rounded-2xl border border-[#2a3347] bg-[#101521]/80 p-3.5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#B4E0D5]">Also open now</p>
              <ul className="mt-2 space-y-1.5">
                {alsoOpen.map((row) => (
                  <li key={row.chapter.key}>
                    <button
                      type="button"
                      onClick={() => onOpenChapter(row.chapter.key)}
                      className="w-full text-left text-[11px] leading-[1.5] tracking-[0.03em] text-[#9fb0b8] transition-colors duration-200 hover:text-[#D8E4E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B4E0D5]"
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
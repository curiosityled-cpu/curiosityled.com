import React from "react";
import AtlasDestination from "@/components/living-journey/AtlasDestination";
import MobileDestinationDeck from "@/components/living-journey/MobileDestinationDeck";
import { CHIP_TONE } from "@/lib/living-journey/atlas";
import { cn } from "@/lib/utils";

/**
 * The Timefold atlas — every chapter as a destination in one field.
 *
 * Wide screens get a constellation: illustrated windows of different sizes
 * standing together on a single quiet horizon, read left to right as the story
 * unfolds. Narrow screens get one destination at a time, swipeable but never
 * swipe-only, with visible controls and a direct picker.
 *
 * Position here is storytelling, not permission. Whether a chapter can be opened
 * comes from that chapter's own gate in the fixture, so a destination may sit
 * before another and still be closed, and two destinations may be open in
 * parallel. The horizon and stems are decoration: they draw no prerequisite.
 */
export default function JourneyAtlas({ rows, state, recommendedKey, onOpenChapter, onPreviewChapter }) {
  if (!rows.length) return null;

  const legend = [
    { tone: "completed", label: "Closed" },
    { tone: "current", label: "Where you are" },
    { tone: "available", label: "Open" },
    { tone: "locked", label: "Not open yet" },
  ];

  return (
    <section aria-labelledby="journey-atlas" className="mx-auto mt-8 max-w-[1200px] px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">The atlas</p>
          <h2 id="journey-atlas" className="mt-1 text-[19px] font-extrabold tracking-tight">
            Every destination in the year
          </h2>
          <p className="mt-1 max-w-[64ch] text-[12px] leading-relaxed text-muted-foreground">
            Read left to right as the story unfolds. Position shows the order of the journey, never
            permission — whether a destination is open comes from its own gate.
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          {legend.map((item) => (
            <li key={item.tone} className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
              <span className={cn("h-2.5 w-2.5 rounded-full border", CHIP_TONE[item.tone])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      {/* Wide screens: the constellation, standing on one horizon. */}
      <div className="mt-4 hidden lg:block">
        <ul className="flex items-end gap-3 overflow-x-auto border-b border-dashed border-border/70 pb-5 [scrollbar-width:thin]">
          {rows.map((row, index) => (
            <AtlasDestination
              key={row.chapter.key}
              row={row}
              index={index}
              state={state}
              isCurrent={row.chapter.key === recommendedKey}
              onOpen={onOpenChapter}
              onPreview={onPreviewChapter}
            />
          ))}
        </ul>
      </div>

      {/* Narrow screens: one destination at a time. */}
      <div className="mt-3 lg:hidden">
        <MobileDestinationDeck
          rows={rows}
          state={state}
          recommendedKey={recommendedKey}
          onOpenChapter={onOpenChapter}
          onPreviewChapter={onPreviewChapter}
        />
      </div>
    </section>
  );
}
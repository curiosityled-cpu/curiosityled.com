import React, { useEffect, useState } from "react";
import FeaturedDestination from "@/components/living-journey/FeaturedDestination";
import AtlasDestination from "@/components/living-journey/AtlasDestination";
import MobileDestinationDeck from "@/components/living-journey/MobileDestinationDeck";
import { CHIP_TONE, worldShareIndexes } from "@/lib/living-journey/atlas";
import { cn } from "@/lib/utils";

/**
 * The Living Atlas — the whole year as one composition.
 *
 * Wide screens get a single field: the destination in focus stands large with its
 * context and its one action, and the rest of the year stands beside it on the
 * same quiet horizon. Each chapter's artwork appears exactly once, because the one
 * in focus is lifted out of the line rather than repeated next to it. Selecting
 * another destination only changes the focus; the recommendation is the source's
 * and stays named, with a way back to it.
 *
 * Narrow screens get one destination at a time — the same content, never a second
 * copy of the desktop composition.
 *
 * Position here is storytelling, not permission. Whether a chapter can be opened
 * comes from that chapter's own gate in the fixture, so a destination may sit
 * before another and still be closed, and two may be open in parallel. The horizon
 * and stems are decoration: they draw no prerequisite.
 */
export default function JourneyAtlas({ rows, state, recommendedKey, onOpenChapter, onPreviewChapter }) {
  const [focusedKey, setFocusedKey] = useState(recommendedKey);

  // The recommendation is the source's: whenever it moves, so does the focus.
  useEffect(() => {
    setFocusedKey(recommendedKey);
  }, [recommendedKey]);

  if (!rows.length) return null;

  const shareIndexes = worldShareIndexes(rows);
  // With no chapter asking for attention — every chapter closed, or a section with
  // nothing configured — the first destination stands in focus and no "return"
  // chrome is offered, because there is nothing to return to.
  const anchorKey = recommendedKey || rows[0].chapter.key;
  const anchorRow = rows.find((row) => row.chapter.key === anchorKey) || rows[0];
  const focusedRow = rows.find((row) => row.chapter.key === focusedKey) || anchorRow;
  const isRecommended = focusedRow.chapter.key === anchorKey;
  const showReturn = !!recommendedKey && !isRecommended;
  const others = rows.filter((row) => row.chapter.key !== focusedRow.chapter.key);

  const legend = [
    { tone: "completed", label: "Closed" },
    { tone: "current", label: "Where you are" },
    { tone: "available", label: "Open" },
    { tone: "locked", label: "Not open yet" },
  ];

  return (
    <section aria-labelledby="journey-atlas" className="mx-auto mt-5 max-w-[1200px] px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Living atlas</p>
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
            <li
              key={item.tone}
              className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground"
            >
              <span className={cn("h-2.5 w-2.5 rounded-full border", CHIP_TONE[item.tone])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      {/* Wide screens: one field, the destination in focus standing in it. */}
      <div className="mt-4 hidden lg:block">
        <ul className="flex items-end gap-2.5 overflow-x-auto border-b border-dashed border-border/70 pb-4 [scrollbar-width:thin]">
          <li className="flex min-w-[380px] shrink-0 grow basis-[420px]">
            <FeaturedDestination
              row={focusedRow}
              state={state}
              isRecommended={isRecommended}
              showReturn={showReturn}
              recommendedLabel={anchorRow.chapter.label}
              shareIndex={shareIndexes[focusedRow.chapter.key] || 0}
              onOpen={onOpenChapter}
              onPreview={onPreviewChapter}
              onReturnToCurrent={() => setFocusedKey(anchorKey)}
            />
          </li>

          {others.map((row) => (
            <AtlasDestination
              key={row.chapter.key}
              row={row}
              state={state}
              isCurrent={row.chapter.key === anchorKey}
              shareIndex={shareIndexes[row.chapter.key] || 0}
              onFocus={setFocusedKey}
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
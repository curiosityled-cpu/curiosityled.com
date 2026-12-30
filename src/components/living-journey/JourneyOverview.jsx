import React from "react";
import TimefoldMasthead from "@/components/living-journey/TimefoldMasthead";
import TimefoldNow from "@/components/living-journey/TimefoldNow";
import JourneyMap from "@/components/living-journey/JourneyMap";

/**
 * Timefold — the journey read as a story rather than a grid of chapters.
 *
 * The masthead states where the year stands, the recommendation stands in its own
 * environment as the one place asking for you now, and below it the whole journey
 * is drawn as a single continuous route: every milestone a stop on one path, each
 * stop a window into that chapter's own ground.
 *
 * Every configured chapter appears exactly once on that route, so the map is the
 * navigation across the whole journey. Opening any of them — a closed one, an open
 * one, a locked preview — changes nothing about progress, eligibility or the
 * recommendation.
 */
export default function JourneyOverview({ fixture, derived, state, onOpenChapter, onPreviewChapter }) {
  const recommendedRow = derived.rowFor(derived.recommendedKey);

  return (
    <div className="pb-12">
      <TimefoldMasthead fixture={fixture} derived={derived} />

      <TimefoldNow
        row={recommendedRow}
        state={state}
        derived={derived}
        onOpenChapter={onOpenChapter}
      />

      <JourneyMap
        rows={derived.rows}
        state={state}
        recommendedKey={derived.recommendedKey}
        onOpenChapter={onOpenChapter}
        onPreviewChapter={onPreviewChapter}
      />

      <p className="mx-auto mt-10 max-w-[1200px] px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Prototype note: progress, eligibility and completion in this Design Lab come from local synthetic
        fixtures. Nothing here reads or writes a learner record, and no award, certificate or backend
        command is triggered.
      </p>
    </div>
  );
}
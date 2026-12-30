import React from "react";
import AtlasMasthead from "@/components/living-journey/AtlasMasthead";
import AtlasMap from "@/components/living-journey/AtlasMap";

/**
 * Atlas of Becoming — the journey read as a chart rather than a list of chapters.
 *
 * One route runs through the year, and every configured chapter is a stop on it:
 * its own environment as the image, its position in the year, and only the facts
 * that chapter's record actually carries. Behind you, Where you are and On the
 * horizon are regions of the same chart, not separate screens.
 *
 * Opening any stop — a closed one, an open one, a locked preview — changes
 * nothing about progress, eligibility or the recommendation.
 */
export default function JourneyOverview({ fixture, derived, state, onOpenChapter }) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <AtlasMasthead fixture={fixture} derived={derived} />

      <AtlasMap
        rows={derived.rows}
        derived={derived}
        state={state}
        onOpenChapter={onOpenChapter}
      />

      <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        Prototype note: progress, eligibility and completion in this Design Lab come from local
        synthetic fixtures. Nothing here reads or writes a learner record, and no award, certificate
        or backend command is triggered.
      </p>
    </div>
  );
}
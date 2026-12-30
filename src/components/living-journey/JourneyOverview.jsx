import React from "react";
import TimefoldMasthead from "@/components/living-journey/TimefoldMasthead";
import JourneyAtlas from "@/components/living-journey/JourneyAtlas";

/**
 * Timefold — the journey read as a landscape of destinations rather than a list.
 *
 * One composition, not two. The masthead states where the year stands in three
 * lines, and the Living Atlas is the page: the destination in focus stands large
 * inside it with its own context and its own action, and the rest of the year
 * stands beside it on the same horizon. The recommended chapter's artwork appears
 * once, because the atlas *is* the hero — there is no separate banner repeating it.
 *
 * Exploring another destination changes the focus and nothing else: progress,
 * eligibility and the recommendation all come from the fixture and the mock state,
 * and opening a chapter never rewrites either.
 */
export default function JourneyOverview({ fixture, derived, state, onOpenChapter, onPreviewChapter }) {
  return (
    <div className="pb-10">
      <TimefoldMasthead fixture={fixture} derived={derived} />

      <JourneyAtlas
        rows={derived.rows}
        state={state}
        recommendedKey={derived.recommendedKey}
        onOpenChapter={onOpenChapter}
        onPreviewChapter={onPreviewChapter}
      />

      <p className="mx-auto mt-6 max-w-[1200px] px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Prototype note: progress, eligibility and completion in this Design Lab come from local synthetic
        fixtures. Nothing here reads or writes a learner record, and no award, certificate or backend
        command is triggered.
      </p>
    </div>
  );
}
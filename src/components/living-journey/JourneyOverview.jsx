import React from "react";
import TimefoldMasthead from "@/components/living-journey/TimefoldMasthead";
import TimefoldBehind from "@/components/living-journey/TimefoldBehind";
import TimefoldNow from "@/components/living-journey/TimefoldNow";
import TimefoldAhead from "@/components/living-journey/TimefoldAhead";

/**
 * Timefold — the journey read as a story in three perspectives rather than a
 * grid of chapters: what is already built behind you, the one chapter asking for
 * you now, and what the year still holds.
 *
 * Every configured chapter appears exactly once in that fold, so the fold itself
 * is the navigation across the whole journey. Opening any of them — a closed one,
 * an open one, a locked preview — changes nothing about progress, eligibility or
 * the recommendation.
 */
export default function JourneyOverview({ fixture, derived, state, onOpenChapter, onPreviewChapter }) {
  const { rows } = derived;
  const recommendedRow = derived.rowFor(derived.recommendedKey);

  const behind = rows.filter((row) => row.status === "completed");
  const alsoOpen = rows.filter((row) => row.status === "available");
  const ahead = rows.filter((row) => row.status === "locked" || row.status === "empty");

  // Anything that is neither behind, recommended nor ahead still belongs on the
  // horizon — a chapter never disappears from the fold.
  const placed = new Set(
    [...behind, ...alsoOpen, ...ahead, recommendedRow].filter(Boolean).map((row) => row.chapter.key)
  );
  const leftovers = rows.filter((row) => !placed.has(row.chapter.key));

  return (
    <div className="pb-12">
      <TimefoldMasthead fixture={fixture} derived={derived} />

      <TimefoldBehind
        rows={behind}
        progress={derived.progress}
        state={state}
        onOpenChapter={onOpenChapter}
      />

      <TimefoldNow
        row={recommendedRow}
        state={state}
        alsoOpen={alsoOpen}
        derived={derived}
        onOpenChapter={onOpenChapter}
      />

      <TimefoldAhead
        rows={[...ahead, ...leftovers]}
        onPreviewChapter={onPreviewChapter}
        onOpenChapter={onOpenChapter}
      />

      <p className="mx-auto mt-10 max-w-[1200px] px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Prototype note: progress, eligibility and completion in this Design Lab come from local synthetic
        fixtures. Nothing here reads or writes a learner record, and no award, certificate or backend
        command is triggered.
      </p>
    </div>
  );
}
import React from "react";
import AtlasMasthead from "@/components/living-journey/AtlasMasthead";
import AtlasMap from "@/components/living-journey/AtlasMap";
import { worldFor } from "@/lib/living-journey/worlds";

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
  const recommended = derived.rowFor(derived.recommendedKey);
  // The wash behind the chart is the recommended chapter's own world, so the
  // atmosphere belongs to the journey instead of an unrelated picture.
  const backdrop =
    worldFor(recommended?.chapter.worldId)?.image ||
    worldFor(derived.rows[0]?.chapter.worldId)?.image ||
    null;

  return (
    <div className="lj-atlas relative overflow-hidden px-5 pb-10 pt-11 sm:px-8 lg:px-12">
      {backdrop && (
        <>
          <img
            src={backdrop}
            alt=""
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 h-[1100px] w-full object-cover opacity-[0.55]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 h-[1100px] w-full"
            style={{ backgroundImage: "linear-gradient(180deg, rgba(16,21,33,0.55), #101521 96%)" }}
          />
        </>
      )}

      <div className="relative">
        <AtlasMasthead fixture={fixture} derived={derived} />

        <AtlasMap
          rows={derived.rows}
          derived={derived}
          state={state}
          onOpenChapter={onOpenChapter}
        />

        <p
          className="lj-atlas-rise mt-6 max-w-[760px] text-[11px] leading-[1.6] tracking-[0.03em] text-[#7d8b9c]"
          style={{ animationDelay: "1s" }}
        >
          Prototype note: progress, eligibility and completion in this Design Lab come from local
          synthetic fixtures. Nothing here reads or writes a learner record, and no award, certificate
          or backend command is triggered.
        </p>
      </div>
    </div>
  );
}
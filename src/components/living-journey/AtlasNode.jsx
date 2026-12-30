import React from "react";
import { ArrowRight, Check, Eye, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { ATLAS_STATE_LABEL } from "@/lib/living-journey/atlas";

/** The recommended stop's one call to action. */
const FILLED =
  "mt-3 inline-flex items-center gap-2 rounded-full border border-[#F4B88E] bg-[#F4B88E] px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-[#101521] transition-[background-color,color,box-shadow] duration-200 hover:bg-[#101521] hover:text-[#F4B88E] hover:shadow-[0_0_16px_rgba(244,184,142,0.4)] active:shadow-[0_0_6px_rgba(244,184,142,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#B4E0D5]";

/** Every other stop: review, open, or the permitted read-only preview. */
const OUTLINE =
  "mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#B4E0D5] bg-transparent px-3 py-[7px] text-[10px] uppercase tracking-[0.18em] text-[#B4E0D5] transition-[background-color,color] duration-200 hover:bg-[#B4E0D5] hover:text-[#101521] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#F4B88E]";

/**
 * One stop on the chart: the chapter's own environment as its image, its
 * position in the year, and only the facts that state carries.
 *
 * A locked stop reveals its gate when it is selected, then opens its read-only
 * preview on the next press or through the button — a locked activity is never
 * launched from here.
 */
export default function AtlasNode({ row, state, isRecommended, isSelected, onSelect, onOpen }) {
  const world = worldFor(row.chapter.worldId);
  const locked = row.status === "locked";
  const empty = row.status === "empty";
  const completed = row.status === "completed";
  const upcoming = isRecommended ? nextMission(row, state) : null;

  // Only optional activities that can actually be started count as still open.
  const optionalOpen = (row.chapter.missions || []).filter(
    (mission) => mission.required === false && missionState(row, mission, state) === "available"
  ).length;

  const actionLabel = isRecommended
    ? "Continue journey"
    : locked
      ? "Read-only preview"
      : completed
        ? "Review"
        : "Open chapter";

  return (
    <article className="min-w-0">
      <button
        type="button"
        onClick={locked && !isSelected ? onSelect : onOpen}
        aria-label={
          locked && !isSelected
            ? `Why ${row.chapter.label} is not open yet`
            : `Open ${row.chapter.label}`
        }
        className="block w-full rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-[#B4E0D5]"
      >
        {world?.image ? (
          <img
            src={world.image}
            alt={`${world.label} environment`}
            className={cn(
              "block rounded-full border object-cover",
              isRecommended
                ? "lj-atlas-halo h-[150px] w-[150px] border-[#F4B88E] shadow-[0_0_0_7px_rgba(244,184,142,0.12)]"
                : "h-[92px] w-[92px] border-[#D8E4E8] shadow-[0_0_0_5px_rgba(216,228,232,0.06)]",
              locked && !isRecommended && "border-dashed border-[#5c6a7d] grayscale brightness-[0.6]",
              empty && !isRecommended && "opacity-60"
            )}
          />
        ) : (
          <div
            aria-hidden
            className={cn(
              "block rounded-full border border-[#5c6a7d] bg-gradient-to-br from-[#1a1526] via-[#241f33] to-[#0d0a13]",
              isRecommended ? "h-[150px] w-[150px]" : "h-[92px] w-[92px]"
            )}
          />
        )}

        <p className="mt-3 text-[9px] uppercase tracking-[0.22em] text-[#B4E0D5]">
          {row.chapter.range} · {ATLAS_STATE_LABEL[row.status]}
        </p>
        <p
          className={cn(
            "mt-1 font-light tracking-[0.08em] text-[#D8E4E8]",
            isRecommended ? "text-[22px]" : "text-[15px]"
          )}
        >
          {row.chapter.label}
        </p>
        <p className="mt-1.5 max-w-[280px] text-[11px] leading-[1.5] tracking-[0.03em] text-[#9fb0b8]">
          {row.chapter.objective}
        </p>
      </button>

      {upcoming && (
        <p className="mt-2.5 text-[11px] leading-[1.5] tracking-[0.05em] text-[#F4B88E]">
          Next: {upcoming.title}
        </p>
      )}

      {completed && (
        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-[1.5] tracking-[0.04em] text-[#7d8b9c]">
          <Check className="mt-px h-3 w-3 shrink-0" aria-hidden />
          <span>
            {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
            {optionalOpen > 0 ? ` · ${optionalOpen} optional open` : ""}
          </span>
        </p>
      )}

      {row.status === "available" && (
        <p className="mt-2 text-[10px] leading-[1.5] tracking-[0.04em] text-[#7d8b9c]">
          {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
        </p>
      )}

      {locked && isSelected && (
        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-[1.5] tracking-[0.04em] text-[#7d8b9c]">
          <Lock className="mt-px h-3 w-3 shrink-0" aria-hidden />
          {row.gateReason}
        </p>
      )}

      {empty && (
        <p className="mt-2 text-[10px] leading-[1.5] tracking-[0.04em] text-[#7d8b9c]">
          {row.chapter.emptyNote || "No activities are configured in this milestone."}
        </p>
      )}

      <button type="button" onClick={onOpen} className={isRecommended ? FILLED : OUTLINE}>
        {locked && <Eye className="h-3 w-3" aria-hidden />}
        {actionLabel}
        {isRecommended && <ArrowRight className="h-3 w-3" aria-hidden />}
      </button>
    </article>
  );
}
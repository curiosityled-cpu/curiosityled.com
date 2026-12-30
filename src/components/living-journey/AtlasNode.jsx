import React from "react";
import { ArrowRight, Check, Eye, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { ATLAS_STATE_LABEL } from "@/lib/living-journey/atlas";

/** The recommended stop's one call to action — the platform's primary action. */
const FILLED =
  "mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-[#0101dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-2";

/** Every other stop: review, open, or the permitted read-only preview. */
const OUTLINE =
  "mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors duration-200 hover:border-[#0202ff] hover:text-[#0202ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-2";

/** The word on a stop's code line takes its colour from what the stop is. */
const STATE_TONE = {
  completed: "text-emerald-600",
  current: "text-[#0202ff]",
  available: "text-[#0202ff]",
  locked: "text-muted-foreground",
  empty: "text-amber-600",
};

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
        className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-4"
      >
        {world?.image ? (
          <img
            src={world.image}
            alt={`${world.label} environment`}
            className={cn(
              "block rounded-full object-cover",
              isRecommended
                ? "lj-atlas-halo h-[150px] w-[150px] border-2 border-[#0202ff]"
                : "h-[92px] w-[92px] border border-border",
              locked && !isRecommended && "border-dashed border-gray-300 grayscale opacity-70",
              empty && !isRecommended && "opacity-60"
            )}
          />
        ) : (
          <div
            aria-hidden
            className={cn(
              "block rounded-full border border-dashed border-gray-300 bg-muted",
              isRecommended ? "h-[150px] w-[150px]" : "h-[92px] w-[92px]"
            )}
          />
        )}

        <p
          className={cn(
            "mt-3 text-[10px] font-semibold uppercase tracking-[0.16em]",
            STATE_TONE[row.status]
          )}
        >
          {row.chapter.range} · {ATLAS_STATE_LABEL[row.status]}
        </p>
        <p
          className={cn(
            "mt-1.5 tracking-tight text-foreground",
            isRecommended ? "text-[22px] font-bold" : "text-[17px] font-semibold"
          )}
        >
          {row.chapter.label}
        </p>
        <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-relaxed text-muted-foreground">
          {row.chapter.objective}
        </p>
      </button>

      {upcoming && (
        <p className="mt-2.5 text-[12.5px] font-medium leading-relaxed text-[#0202ff]">
          Next: {upcoming.title}
        </p>
      )}

      {completed && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
          <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" aria-hidden />
          <span>
            {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
            {optionalOpen > 0 ? ` · ${optionalOpen} optional open` : ""}
          </span>
        </p>
      )}

      {row.status === "available" && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
          {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
        </p>
      )}

      {locked && isSelected && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
          {row.gateReason}
        </p>
      )}

      {empty && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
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
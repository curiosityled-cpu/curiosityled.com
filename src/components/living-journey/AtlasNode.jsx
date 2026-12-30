import React from "react";
import { ArrowRight, Check, Eye, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { missionState, nextMission } from "@/lib/living-journey/progress";
import { ATLAS_STATE_LABEL } from "@/lib/living-journey/atlas";

/** Status chips, in the platform's badge language. */
const STATE_CHIP = {
  completed: "bg-emerald-50 text-emerald-700",
  current: "bg-[#0202ff]/10 text-[#0202ff]",
  available: "bg-[#0202ff]/10 text-[#0202ff]",
  locked: "bg-gray-100 text-gray-500",
  empty: "bg-amber-50 text-amber-700",
};

const ACTION_PRIMARY =
  "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#0202ff] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0101dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]";

const ACTION_SECONDARY =
  "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]";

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
    <article
      className={cn(
        "flex h-full flex-col rounded-xl border bg-card p-3 shadow-sm transition-shadow",
        isRecommended ? "border-[#0202ff]/40 shadow-md" : "border-border hover:shadow-md"
      )}
    >
      <button
        type="button"
        onClick={locked && !isSelected ? onSelect : onOpen}
        aria-label={
          locked && !isSelected
            ? `Why ${row.chapter.label} is not open yet`
            : `Open ${row.chapter.label}`
        }
        className="flex w-full items-start gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
      >
        {world?.image ? (
          <img
            src={world.image}
            alt={`${world.label} environment`}
            className={cn(
              "shrink-0 rounded-full border-2 object-cover",
              isRecommended
                ? "lj-atlas-halo h-16 w-16 border-[#0202ff]"
                : "h-12 w-12 border-border",
              locked && "border-dashed grayscale opacity-60",
              empty && !locked && "opacity-60"
            )}
          />
        ) : (
          <div
            aria-hidden
            className={cn(
              "shrink-0 rounded-full border-2 border-border bg-muted",
              isRecommended ? "h-16 w-16" : "h-12 w-12"
            )}
          />
        )}

        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
              STATE_CHIP[row.status]
            )}
          >
            {ATLAS_STATE_LABEL[row.status]}
          </span>
          <p className="mt-1 text-sm font-semibold leading-snug text-foreground">
            {row.chapter.label}
          </p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            {row.chapter.range}
          </p>
        </div>
      </button>

      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
        {row.chapter.objective}
      </p>

      {upcoming && (
        <p className="mt-1.5 truncate text-xs font-semibold text-[#0202ff]">Next: {upcoming.title}</p>
      )}

      {completed && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" aria-hidden />
          <span>
            {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
            {optionalOpen > 0 ? ` · ${optionalOpen} optional open` : ""}
          </span>
        </p>
      )}

      {row.status === "available" && (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {row.progress.requiredCompleted} of {row.progress.requiredTotal} required done
        </p>
      )}

      {locked && isSelected && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
          {row.gateReason}
        </p>
      )}

      {empty && (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {row.chapter.emptyNote || "No activities are configured in this milestone."}
        </p>
      )}

      <div className="mt-auto pt-3">
        <button
          type="button"
          onClick={onOpen}
          className={isRecommended ? ACTION_PRIMARY : ACTION_SECONDARY}
        >
          {locked && <Eye className="h-3.5 w-3.5" aria-hidden />}
          {actionLabel}
          {isRecommended && <ArrowRight className="h-3.5 w-3.5" aria-hidden />}
        </button>
      </div>
    </article>
  );
}
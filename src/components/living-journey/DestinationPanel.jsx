import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CornerDownRight, Info, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/living-journey/MissionBadges";
import { CHIP_TONE, destinationCopy } from "@/lib/living-journey/destinationCopy";
import { nextMission } from "@/lib/living-journey/progress";

/**
 * The decision area beside the world.
 *
 * Everything here is read from the selected chapter's own derived row: its gate,
 * its required counts, its next eligible activity. It never repeats the environment
 * artwork, and it offers exactly one primary action.
 */
export default function DestinationPanel({
  row,
  state,
  isCurrent,
  place,
  onEnter,
  onReturnToCurrent,
  enterDisabled,
  enterNote,
}) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  if (!row) {
    return (
      <aside className="rounded-2xl border border-dashed border-border bg-card p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Destination
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Select a place in the world to see what it holds.
        </p>
      </aside>
    );
  }

  const { chapter, progress } = row;
  const copy = destinationCopy(row, isCurrent, state);
  const next = nextMission(row, state);
  const optionalTotal = Math.max(0, progress.total - progress.requiredTotal);
  const optionalDone = Math.max(0, progress.completed - progress.requiredCompleted);
  const optionalRemaining = optionalTotal - optionalDone;

  return (
    <motion.aside
      key={row.chapter.key}
      className="rounded-2xl border border-border bg-card p-4 shadow-[0_18px_50px_-45px_rgba(15,23,42,0.7)]"
      aria-labelledby={titleId}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            CHIP_TONE[copy.tone]
          )}
        >
          {copy.chip}
        </span>
        {isCurrent && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#0202ff]/25 bg-[#0202ff]/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0202ff]">
            <Sparkles className="h-2.5 w-2.5" /> Recommended
          </span>
        )}
      </div>

      <h2 id={titleId} className="mt-2 text-[20px] font-extrabold leading-[1.12] tracking-tight">
        {chapter.label}
      </h2>
      <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
        {chapter.range}
        {place && (
          <>
            <span className="mx-1.5 opacity-40">·</span>
            {place}
          </>
        )}
      </p>

      {chapter.objective && (
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">{chapter.objective}</p>
      )}

      {copy.empty ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-700">Empty chapter</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-amber-800">
            {chapter.emptyNote ||
              "No activities are configured here. It is shown as empty rather than treated as complete."}
          </p>
        </div>
      ) : (
        <div className="mt-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Required activities
            </p>
            <p className="text-[11px] font-bold tabular-nums text-muted-foreground">{progress.percent}%</p>
          </div>
          <ProgressBar
            value={progress.percent}
            className="mt-1.5"
            tone={progress.complete ? "bg-emerald-500" : "bg-[#0202ff]"}
          />
          <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
            {progress.requiredCompleted} of {progress.requiredTotal} required completed
            {optionalTotal > 0 && (
              <>
                <span className="mx-1.5 opacity-40">·</span>
                {optionalDone} of {optionalTotal} optional
              </>
            )}
          </p>
          {progress.complete && optionalRemaining > 0 && (
            <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
              {optionalRemaining === 1 ? "One optional activity" : `${optionalRemaining} optional activities`}{" "}
              {optionalRemaining === 1 ? "remains" : "remain"} open — not required to close this chapter.
            </p>
          )}
        </div>
      )}

      {copy.locked && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
          <Lock className="mt-px h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Not yet available.</span>{" "}
            {row.gateReason || "This chapter is not open yet."}
          </p>
        </div>
      )}

      {!copy.empty && next && !copy.done && (
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
          <span className="font-bold uppercase tracking-[0.1em] text-[10px] text-muted-foreground">
            Next activity
          </span>
          <br />
          <span className="font-semibold text-foreground">{next.title}</span>
        </p>
      )}

      <Button
        className={cn(
          "mt-3.5 h-10 w-full gap-1.5 text-[13px] font-semibold",
          copy.locked ? "bg-card text-foreground" : "bg-[#0202ff] text-white hover:bg-[#0101dd]"
        )}
        variant={copy.locked ? "outline" : "default"}
        onClick={() => onEnter(row.chapter.key)}
        disabled={enterDisabled}
      >
        {copy.locked && <Lock className="h-3.5 w-3.5" />}
        {copy.action}
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>

      {enterDisabled && enterNote && (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          {enterNote}
        </p>
      )}

      {!isCurrent && onReturnToCurrent && (
        <Button
          variant="ghost"
          className="mt-1 h-9 w-full gap-1.5 text-[12px] font-semibold text-[#0202ff] hover:bg-[#0202ff]/10"
          onClick={onReturnToCurrent}
        >
          <CornerDownRight className="h-3.5 w-3.5" /> Return to current
        </Button>
      )}
    </motion.aside>
  );
}
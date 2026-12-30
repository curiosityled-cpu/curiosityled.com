import React from "react";
import { ArrowRight, Check, Lock, MapPin, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import {
  CHIP_TONE,
  destinationCopy,
  destinationFraming,
  destinationZone,
} from "@/lib/living-journey/atlas";
import { ProgressBar } from "@/components/living-journey/MissionBadges";
import { nextMission } from "@/lib/living-journey/progress";

/**
 * The destination in focus — the atlas's own centre, not a separate hero.
 *
 * This is the one chapter the composition is standing in, and it carries that
 * chapter's whole context: where it falls in the year, what it is for, the next
 * activity inside it, how far along it is, and the one action that follows.
 *
 * The artwork is atmosphere only; every word sits on the card surface beneath it,
 * so nothing depends on how busy the source image happens to be. When the person
 * is looking at a destination other than the recommendation, the recommendation
 * is named here in words and the way back is a control, never an assumption.
 */
export default function FeaturedDestination({
  row,
  state,
  isRecommended,
  showReturn = false,
  recommendedLabel,
  shareIndex = 0,
  onOpen,
  onPreview,
  onReturnToCurrent,
}) {
  const world = worldFor(row.chapter.worldId);
  const zone = destinationZone(row, state);
  const copy = destinationCopy(row, isRecommended, state);
  const upcoming = nextMission(row, state);
  const framing = destinationFraming(zone, shareIndex, 1.06);
  const StatusIcon = copy.done ? Check : copy.locked ? Lock : Sparkles;
  // Said once: the recommendation is named on the artwork, everything else in words below.
  const showCurrentChip = isRecommended && copy.tone === "current";

  const act = () => (copy.locked ? onPreview(row.chapter.key) : onOpen(row.chapter.key));

  return (
    <div className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_28px_70px_-50px_rgba(2,2,255,0.9)]">
      <div className="relative h-[224px] shrink-0 overflow-hidden bg-slate-900">
        {world?.image ? (
          <img
            src={world.image}
            alt=""
            aria-hidden
            className={cn("absolute inset-0 h-full w-full object-cover", copy.locked && "saturate-[0.88]")}
            style={framing}
          />
        ) : (
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 bg-gradient-to-br",
              world?.sceneTone || "from-[#101828] via-[#1b2233] to-[#080b12]"
            )}
          />
        )}

        {/* The image settles into the card instead of ending in a box. */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card to-transparent" />

        {showCurrentChip && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#0202ff] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            <Sparkles className="h-2.5 w-2.5" /> Where you are
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 px-4 pb-4 pt-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {!showCurrentChip && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  CHIP_TONE[copy.tone]
                )}
              >
                <StatusIcon className="h-2.5 w-2.5" />
                {copy.chip}
              </span>
            )}
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {row.chapter.range}
            </span>
          </div>

          <h3 className="mt-1.5 text-[21px] font-extrabold leading-tight tracking-tight">
            {row.chapter.label}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {row.chapter.objective}
          </p>

          {upcoming && (
            <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-semibold">
              <MapPin className="h-3 w-3 shrink-0 text-[#0202ff]" />
              <span className="truncate">Next: {upcoming.title}</span>
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold text-muted-foreground">
              {copy.detail}
              {copy.optionalOpen > 0 && <span className="font-medium"> · {copy.optionalOpen} optional open</span>}
            </p>
            <p className="text-[11px] font-bold tabular-nums text-muted-foreground">{row.progress.percent}%</p>
          </div>
          <ProgressBar
            value={row.progress.percent}
            className="mt-1.5 h-1"
            tone={copy.done ? "bg-emerald-500" : "bg-[#0202ff]"}
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              className="h-9 gap-1.5 bg-[#0202ff] px-3.5 text-[12.5px] font-bold text-white hover:bg-[#0101dd]"
              onClick={act}
            >
              {copy.action} <ArrowRight className="h-3.5 w-3.5" />
            </Button>

            {showReturn && (
              <Button
                variant="outline"
                className="h-9 gap-1.5 px-3 text-[12px] font-bold"
                onClick={onReturnToCurrent}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Return to current
              </Button>
            )}
          </div>

          {showReturn && (
            <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
              Exploring only — the journey still points to {recommendedLabel}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
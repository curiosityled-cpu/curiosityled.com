import React from "react";
import { ArrowRight, CheckCircle2, Compass, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProgressRing from "@/components/living-journey/ProgressRing";
import ChapterCard from "@/components/living-journey/ChapterCard";
import JourneyStory from "@/components/living-journey/JourneyStory";
import WorldArt from "@/components/living-journey/WorldArt";
import { StatusBadge } from "@/components/living-journey/MissionBadges";
import { worldFor } from "@/lib/living-journey/worlds";
import { nextMission } from "@/lib/living-journey/progress";

/**
 * The journey overview: the whole first year at a glance, with one recommended
 * place to continue. Choosing a chapter elsewhere never moves that recommendation.
 */
export default function JourneyOverview({ fixture, derived, state, onOpenChapter, onPreviewChapter }) {
  const { journey } = fixture;
  const recommendedRow = derived.rowFor(derived.recommendedKey);
  const lastRow = derived.rows[derived.rows.length - 1] || null;
  const world = worldFor(recommendedRow?.chapter.worldId);
  const upcoming = recommendedRow ? nextMission(recommendedRow, state) : null;

  return (
    <div className="mx-auto max-w-[1400px] space-y-7 px-4 py-6 sm:px-6 sm:py-8">
      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <Compass className="h-3 w-3" /> Journey overview
              </p>
              <h1 className="mt-3 text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-[34px]">
                {journey.title}
              </h1>
              <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
                {journey.objective}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-muted-foreground">
                <span>{journey.audience}</span>
                <span className="hidden h-1 w-1 rounded-full bg-muted-foreground/50 sm:block" />
                <span>{journey.durationLabel}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-border pt-5">
              <ProgressRing
                value={derived.progress.percent}
                label="Journey progress"
                sublabel={
                  derived.progress.requiredTotal
                    ? `${derived.progress.requiredCompleted} of ${derived.progress.requiredTotal} required activities`
                    : "No required activities"
                }
              />
              <div className="text-sm">
                <p className="font-semibold">
                  {derived.progress.chaptersComplete} of {derived.progress.chaptersTotal} chapters closed
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {derived.progress.complete
                    ? "Every chapter is complete in this fixture."
                    : "Progress counts required activities only."}
                </p>
              </div>
            </div>
          </div>

          {recommendedRow ? (
            <WorldArt world={world} rounded="rounded-none" className="min-h-[220px] lg:min-h-full">
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    <Sparkles className="h-2.5 w-2.5" /> Recommended now
                  </span>
                  <StatusBadge status={recommendedRow.status} />
                </div>
                <h2 className="mt-2.5 text-lg font-extrabold tracking-tight text-white">
                  {recommendedRow.chapter.label}
                </h2>
                <p className="mt-1 line-clamp-2 max-w-[42ch] text-xs leading-relaxed text-white/75">
                  {recommendedRow.chapter.objective}
                </p>
                {upcoming && (
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
                    <MapPin className="h-3 w-3" /> Next: {upcoming.title}
                  </p>
                )}
                <Button
                  className="mt-4 h-9 w-full gap-1.5 bg-white text-xs font-bold text-slate-900 hover:bg-white/90 sm:w-auto"
                  onClick={() => onOpenChapter(recommendedRow.chapter.key)}
                >
                  Continue chapter <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </WorldArt>
          ) : (
            <div className="flex flex-col justify-center gap-3 border-t border-border p-6 lg:border-l lg:border-t-0 lg:p-8">
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <CheckCircle2 className="h-2.5 w-2.5" /> Nothing waiting
              </span>
              <h2 className="text-lg font-extrabold tracking-tight">
                {derived.progress.complete ? "This journey is complete" : "No chapter is open to work on"}
              </h2>
              <p className="max-w-[40ch] text-xs leading-relaxed text-muted-foreground">
                Every chapter that can be completed in this fixture is closed. A milestone shown as empty has
                no activities configured, so there is nothing to launch there either.
              </p>
              {lastRow && (
                <Button
                  variant="outline"
                  className="h-9 w-full gap-1.5 text-xs font-bold sm:w-auto"
                  onClick={() => onOpenChapter(lastRow.chapter.key)}
                >
                  Review {lastRow.chapter.label} <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <JourneyStory derived={derived} onOpenChapter={onOpenChapter} />

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Chapters</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Each chapter is its own page. Opening one changes nothing about eligibility or progress.
            </p>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {derived.rows.length} configured
          </p>
        </div>

        {derived.rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            This fixture has no chapters configured.
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {derived.rows.map((row) => (
              <ChapterCard key={row.chapter.key} row={row} onOpen={onOpenChapter} onPreview={onPreviewChapter} />
            ))}
          </div>
        )}
      </section>

      <p className="pb-2 text-[11px] leading-relaxed text-muted-foreground">
        Prototype note: progress, eligibility and completion in this Design Lab come from local synthetic
        fixtures. Nothing here reads or writes a learner record, and no award, certificate or backend
        command is triggered.
      </p>
    </div>
  );
}
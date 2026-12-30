import React from "react";
import { ArrowRight, CheckCircle2, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/living-journey/MissionBadges";
import { worldFor } from "@/lib/living-journey/worlds";
import { nextMission, missionState } from "@/lib/living-journey/progress";

/**
 * Where you are — the one chapter the journey is asking for, standing in its own
 * environment. This is the fold's centre: everything above is done, everything
 * below is not open yet.
 *
 * The recommendation here is the source's, and it is shown once. Any other
 * chapter that happens to be open sits underneath it, clearly second: opening
 * one never moves the recommendation.
 */
export default function TimefoldNow({ row, state, alsoOpen = [], derived, onOpenChapter }) {
  const lastRow = derived.rows[derived.rows.length - 1] || null;

  return (
    <section aria-labelledby="timefold-now" className="mx-auto max-w-[1200px] px-4 pt-9 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0202ff]">Where you are</p>
          <h2 id="timefold-now" className="mt-1 text-[19px] font-extrabold tracking-tight">
            {row ? "The chapter asking for you now" : "Nothing is open to work on"}
          </h2>
        </div>
        {row && <StatusBadge status={row.status} />}
      </div>

      {row ? (
        <RecommendedChapter row={row} state={state} onOpenChapter={onOpenChapter} />
      ) : (
        <div className="mt-4 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <CheckCircle2 className="h-2.5 w-2.5" />
            {derived.progress.complete ? "Journey complete" : "Nothing waiting"}
          </span>
          <h3 className="mt-3 text-[20px] font-extrabold tracking-tight">
            {derived.progress.complete ? "Every chapter in this journey is closed" : "No chapter is open in this snapshot"}
          </h3>
          <p className="mt-2 max-w-[56ch] text-[13px] leading-relaxed text-muted-foreground">
            A milestone shown as empty has no activities configured, so there is nothing to start there
            either. Review a closed chapter from Behind you, or read what the horizon holds.
          </p>
          {lastRow && (
            <Button
              variant="outline"
              className="mt-4 h-9 gap-1.5 text-xs font-bold"
              onClick={() => onOpenChapter(lastRow.chapter.key)}
            >
              Review {lastRow.chapter.label} <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      )}

      {alsoOpen.length > 0 && (
        <div className="mt-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Also open now
          </p>
          <p className="mt-1 max-w-[58ch] text-[11.5px] leading-relaxed text-muted-foreground">
            Open in this snapshot but not the recommended next step. Opening one changes nothing about
            the recommendation above.
          </p>
          <ul className="mt-3 space-y-2">
            {alsoOpen.map((other) => (
              <li key={other.chapter.key}>
                <button
                  type="button"
                  onClick={() => onOpenChapter(other.chapter.key)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      {other.chapter.range}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-bold">{other.chapter.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                    {other.progress.requiredCompleted}/{other.progress.requiredTotal}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function RecommendedChapter({ row, state, onOpenChapter }) {
  const world = worldFor(row.chapter.worldId);
  const upcoming = nextMission(row, state);
  // Only optional activities that can actually be started now — an optional one
  // that is still locked is not "open".
  const optionalOpen = (row.chapter.missions || []).filter(
    (mission) => mission.required === false && missionState(row, mission, state) === "available"
  ).length;

  return (
    <article className="mt-4 overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_70px_-46px_rgba(2,2,255,0.6)]">
      <div className="relative h-[240px] overflow-hidden bg-slate-900 sm:h-[320px] lg:h-[380px]">
        {world?.image ? (
          <img
            src={world.image}
            alt={`${world.label} environment`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className={cn("absolute inset-0 bg-gradient-to-br", world?.sceneTone || "from-[#101828] via-[#1b2233] to-[#080b12]")}
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
              <Sparkles className="h-2.5 w-2.5" /> Recommended now
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
              {row.chapter.range}
            </span>
          </div>

          <h3 className="mt-2.5 max-w-[24ch] text-[24px] font-extrabold leading-[1.08] tracking-tight text-white sm:text-[30px]">
            {row.chapter.label}
          </h3>
          <p className="mt-2 max-w-[52ch] text-[12.5px] leading-relaxed text-white/75 sm:text-[13px]">
            {row.chapter.objective}
          </p>

          {upcoming && (
            <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">Next: {upcoming.title}</span>
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              className="h-10 gap-1.5 bg-white px-4 text-[13px] font-bold text-slate-900 hover:bg-white/90"
              onClick={() => onOpenChapter(row.chapter.key)}
            >
              Continue journey <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <p className="text-[11px] font-semibold text-white/75">
              {row.progress.requiredCompleted} of {row.progress.requiredTotal} required · {row.progress.percent}%
              {optionalOpen > 0 && <span className="font-medium"> · {optionalOpen} optional open</span>}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
import React from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/living-journey/MissionBadges";
import { missionState } from "@/lib/living-journey/progress";

/**
 * Behind you — the part of the year already built. Each closed chapter is a stop
 * on the spine you can step back into, with what it actually took to close it.
 *
 * The achievements named here are read from the fixture's own records: a chapter
 * closes when its required activities are done, and any activity left undone is
 * an optional one. Nothing is awarded or invented.
 */
export default function TimefoldBehind({ rows, progress, state, onOpenChapter }) {
  if (!rows.length) return null;

  return (
    <section aria-labelledby="timefold-behind" className="mx-auto max-w-[1200px] px-4 pt-9 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">Behind you</p>
          <h2 id="timefold-behind" className="mt-1 text-[19px] font-extrabold tracking-tight">
            What you have already built
          </h2>
        </div>
        <p className="text-[11.5px] font-semibold text-muted-foreground">
          {progress.requiredCompleted} activities complete · {progress.chaptersComplete}{" "}
          {progress.chaptersComplete === 1 ? "chapter" : "chapters"} closed
        </p>
      </div>

      <ol className="mt-4 space-y-2 border-l border-emerald-200/70 pl-5">
        {rows.map((row) => {
          // A closed chapter's remaining activities can only be the optional ones,
          // and only those that can actually be started are called open.
          const optionalOpen = (row.chapter.missions || []).filter(
            (mission) =>
              mission.required === false && missionState(row, mission, state) === "available"
          ).length;

          return (
            <li key={row.chapter.key} className="relative">
              <span
                aria-hidden
                className="absolute -left-[1.25rem] top-5 grid h-4 w-4 -translate-x-1/2 place-items-center rounded-full border-2 border-emerald-500 bg-emerald-500 text-white"
              >
                <Check className="h-2.5 w-2.5" />
              </span>

              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                        {row.chapter.range}
                      </p>
                      <StatusBadge status={row.status} />
                    </div>
                    <h3 className="mt-1 text-[15.5px] font-extrabold tracking-tight">{row.chapter.label}</h3>
                    <p className="mt-1 max-w-[56ch] text-[12.5px] leading-relaxed text-muted-foreground">
                      {row.chapter.objective}
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
                      {row.progress.requiredCompleted} of {row.progress.requiredTotal} required activities done
                      {optionalOpen > 0 && (
                        <span className="font-medium">
                          {" "}
                          · {optionalOpen} optional {optionalOpen === 1 ? "activity" : "activities"} still open
                        </span>
                      )}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 shrink-0 gap-1.5 text-xs"
                    onClick={() => onOpenChapter(row.chapter.key)}
                  >
                    Review <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
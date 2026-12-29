import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Compass, Eye, PlayCircle, RotateCcw } from "lucide-react";
import PreviewBanner from "@/components/living-journey/PreviewBanner";
import PreviewClosed from "@/components/living-journey/PreviewClosed";
import TimefoldPath from "@/components/living-journey/TimefoldPath";
import {
  chaptersWithState,
  journeyProgress,
  nextAction,
} from "@/lib/livingJourney/chapterState";
import { findJourneyFixture } from "@/lib/livingJourney/fixtures";
import { enableLivingJourneyPreview, livingJourneyPreviewEnabled } from "@/lib/livingJourney/flag";

/**
 * The Timefold: one journey as a continuous path of chapters. Finished chapters
 * can be reviewed, the chapter in play opens to work in, and later chapters open
 * as a look ahead only. Choosing a chapter is always separate from the
 * recommended next action, which stays at the top.
 */
export default function LivingJourneyOverview() {
  const { journeyKey } = useParams();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(() => livingJourneyPreviewEnabled());

  const journey = useMemo(() => {
    const fixture = findJourneyFixture(journeyKey);
    if (!fixture) return null;
    return {
      ...fixture,
      chapters: chaptersWithState(fixture),
      progress: journeyProgress(fixture),
      next: nextAction(fixture),
    };
  }, [journeyKey]);

  if (!enabled) {
    return (
      <div className="pf-canvas min-h-screen pb-16">
        <PreviewClosed
          onEnable={() => {
            enableLivingJourneyPreview();
            setEnabled(true);
          }}
        />
      </div>
    );
  }

  if (!journey) {
    return (
      <div className="pf-canvas min-h-screen pb-16">
        <PreviewBanner onExit={() => setEnabled(false)} />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <p className="font-semibold text-[var(--pf-text)]">That journey is not in the preview.</p>
          <Link
            to="/journey-preview"
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#0202ff] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the preview home
          </Link>
        </div>
      </div>
    );
  }

  const currentChapter = journey.chapters.find((chapter) => chapter.state === "current") || null;
  const futureCount = journey.chapters.filter((chapter) => chapter.state === "future").length;

  return (
    <div className="pf-canvas min-h-screen pb-16">
      <PreviewBanner onExit={() => setEnabled(false)} />

      <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8">
        <Link
          to="/journey-preview"
          className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your development
        </Link>

        <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <header className="overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm">
              <div className="border-b border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-5 py-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
                  {journey.tenant} · {journey.roleWorld}
                </span>
              </div>
              <div className="p-5">
                <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-[var(--pf-text)]">
                  {journey.title}
                </h1>
                <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--pf-muted)]">
                  {journey.description}
                </p>

                <div className="mt-4 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-bold text-[var(--pf-text)]">
                      {journey.progress.done} of {journey.progress.total} required steps complete
                    </p>
                    <p className="text-[12px] font-bold tabular-nums text-[var(--pf-text)]">
                      {journey.progress.percent}%
                    </p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                    <div
                      className="h-full rounded-full bg-[#0202ff]"
                      style={{ width: `${journey.progress.percent}%` }}
                    />
                  </div>
                  {futureCount > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--pf-muted)]">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {futureCount} chapter{futureCount === 1 ? "" : "s"} can be previewed but not started.
                    </p>
                  )}
                </div>
              </div>
            </header>

            <div className="mt-6 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-extrabold tracking-tight text-[var(--pf-text)]">
                  The year, chapter by chapter
                </h2>
                <p className="text-[12px] text-[var(--pf-muted)]">
                  Review what is closed, work in the chapter you are in, look ahead at what comes next.
                </p>
              </div>
            </div>

            <div className="mt-3">
              <TimefoldPath journeyKey={journey.key} chapters={journey.chapters} />
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-sm">
              {journey.next ? (
                <>
                  <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pf-accent)]">
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    Next up
                  </p>
                  <h2 className="mt-1 text-[15px] font-extrabold leading-snug tracking-tight text-[var(--pf-text)]">
                    {journey.next.step.title}
                  </h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--pf-muted)]">
                    {journey.next.chapter.label} · {journey.next.step.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/journey-preview/${journey.key}/${journey.next.chapter.key}`)
                    }
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0202ff] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#0101dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    Continue
                  </button>
                </>
              ) : (
                <p className="text-[12.5px] leading-relaxed text-[var(--pf-muted)]">
                  Every required step in this journey is done.
                </p>
              )}

              {currentChapter && (
                <button
                  type="button"
                  onClick={() => navigate(`/journey-preview/${journey.key}/${currentChapter.key}`)}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[var(--pf-border)] bg-[var(--pf-panel)] px-4 py-2 text-[12px] font-bold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Return to {currentChapter.label}
                </button>
              )}

              <div className="mt-4 border-t border-[var(--pf-soft-border)] pt-3">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                  What this journey earns
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--pf-muted)]">
                  A completion record at day 365, plus a chapter record at each closed milestone.
                </p>
              </div>
            </div>

            <Link
              to="/journey-preview"
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)]"
            >
              All journeys <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Eye, Info, LayoutGrid, List, RotateCcw } from "lucide-react";
import PreviewBanner from "@/components/living-journey/PreviewBanner";
import PreviewClosed from "@/components/living-journey/PreviewClosed";
import SceneStage from "@/components/living-journey/SceneStage";
import ChapterStepList from "@/components/living-journey/ChapterStepList";
import ChapterRecap from "@/components/living-journey/ChapterRecap";
import DecisionTheater from "@/components/living-journey/DecisionTheater";
import { chapterProgress, chaptersWithState, findChapter } from "@/lib/livingJourney/chapterState";
import { findJourneyFixture } from "@/lib/livingJourney/fixtures";
import { kindMeta, statusMeta } from "@/lib/livingJourney/stepKinds";
import { enableLivingJourneyPreview, livingJourneyPreviewEnabled } from "@/lib/livingJourney/flag";
import { cn } from "@/lib/utils";

const VIEW_BUTTON =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

const STATE_PILL = {
  done: "border-emerald-200 bg-emerald-50 text-emerald-800",
  current: "border-[#0202ff]/30 bg-[#0202ff]/10 text-[#0202ff]",
  future: "border-[var(--pf-border)] bg-[var(--pf-panel)] text-[var(--pf-muted)]",
};

/**
 * One chapter of a journey, as a place. The role world is the background; the
 * steps are the substance. The list is always one tap away and stays in sync
 * with whichever stop is selected on the scene.
 */
export default function LivingJourneyChapter() {
  const { journeyKey, sectionKey } = useParams();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(() => livingJourneyPreviewEnabled());
  const [view, setView] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches
      ? "scene"
      : "list"
  );
  const [picked, setPicked] = useState(null);

  const journey = useMemo(() => {
    const fixture = findJourneyFixture(journeyKey);
    if (!fixture) return null;
    return { ...fixture, chapters: chaptersWithState(fixture) };
  }, [journeyKey]);

  const chapter = journey ? findChapter(journey, sectionKey) : null;
  const steps = chapter?.steps || [];
  const previewOnly = chapter?.state === "future";

  const defaultKey = useMemo(() => {
    const open = steps.find((entry) => entry.status === "open");
    return (open || steps[0])?.key || null;
  }, [steps]);

  useEffect(() => {
    setPicked(null);
  }, [sectionKey]);

  const selectedKey = picked || defaultKey;
  const selected = steps.find((entry) => entry.key === selectedKey) || null;

  const currentChapter = journey?.chapters.find((entry) => entry.state === "current") || null;
  const nextChapter = chapter
    ? journey.chapters[journey.chapters.findIndex((entry) => entry.key === chapter.key) + 1] || null
    : null;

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

  if (!journey || !chapter) {
    return (
      <div className="pf-canvas min-h-screen pb-16">
        <PreviewBanner onExit={() => setEnabled(false)} />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <p className="font-semibold text-[var(--pf-text)]">That chapter is not in the preview.</p>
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

  const progress = chapterProgress(chapter);
  const kind = selected ? kindMeta(selected.kind) : null;
  const status = selected ? statusMeta(selected.status) : null;

  return (
    <div className="pf-canvas min-h-screen pb-16">
      <PreviewBanner onExit={() => setEnabled(false)} />

      <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={`/journey-preview/${journey.key}`}
            className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {journey.title}
          </Link>

          {currentChapter && currentChapter.key !== chapter.key && (
            <button
              type="button"
              onClick={() => navigate(`/journey-preview/${journey.key}/${currentChapter.key}`)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Return to now
            </button>
          )}
        </div>

        <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <header>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
                  {chapter.range}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                    STATE_PILL[chapter.state]
                  )}
                >
                  {chapter.state === "done"
                    ? "Closed"
                    : chapter.state === "current"
                      ? "In play"
                      : "Not open yet"}
                </span>
                <span className="text-[10.5px] font-bold tabular-nums text-[var(--pf-muted)]">
                  {progress.done}/{progress.total} required
                </span>
              </div>

              <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-tight text-[var(--pf-text)] sm:text-[27px]">
                {chapter.label}
              </h1>
              <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--pf-muted)]">
                {chapter.entry || chapter.summary}
              </p>
            </header>

            {previewOnly && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-panel)] px-3.5 py-3">
                <Eye className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--pf-muted)]" aria-hidden="true" />
                <p className="text-[12px] leading-relaxed text-[var(--pf-muted)]">
                  This chapter has not opened yet. You can see what is coming and how it is shaped, but
                  nothing here can be started.
                </p>
              </div>
            )}

            {/* Scene / List */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold tracking-tight text-[var(--pf-text)]">
                {steps.length} step{steps.length === 1 ? "" : "s"} in this chapter
              </h2>
              <div
                role="tablist"
                aria-label="Chapter view"
                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "scene"}
                  onClick={() => setView("scene")}
                  className={cn(
                    VIEW_BUTTON,
                    view === "scene"
                      ? "bg-[var(--pf-soft)] text-[var(--pf-text)]"
                      : "text-[var(--pf-muted)] hover:text-[var(--pf-text)]"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /> Scene
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "list"}
                  onClick={() => setView("list")}
                  className={cn(
                    VIEW_BUTTON,
                    view === "list"
                      ? "bg-[var(--pf-soft)] text-[var(--pf-text)]"
                      : "text-[var(--pf-muted)] hover:text-[var(--pf-text)]"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" /> List
                </button>
              </div>
            </div>

            <div className="mt-3">
              {view === "scene" ? (
                <SceneStage
                  sceneKey={chapter.scene}
                  hotspots={chapter.hotspots}
                  steps={steps}
                  selectedKey={selectedKey}
                  onSelect={setPicked}
                />
              ) : (
                <ChapterStepList
                  steps={steps}
                  selectedKey={selectedKey}
                  onSelect={setPicked}
                  previewOnly={previewOnly}
                />
              )}
            </div>

            {/* The selected step */}
            {selected && kind && status && (
              <section
                aria-labelledby="selected-step"
                className="mt-3 rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      kind.chip
                    )}
                  >
                    <kind.Icon className="h-2.5 w-2.5" aria-hidden="true" />
                    {kind.label}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      status.chip
                    )}
                  >
                    {status.label}
                  </span>
                </div>

                <h3
                  id="selected-step"
                  className="mt-1.5 text-[16px] font-extrabold leading-snug tracking-tight text-[var(--pf-text)]"
                >
                  {selected.title}
                </h3>
                {selected.subtitle && (
                  <p className="mt-0.5 text-[12.5px] text-[var(--pf-muted)]">{selected.subtitle}</p>
                )}

                <p className="mt-2 flex items-start gap-1.5 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-3 py-2.5 text-[11.5px] leading-relaxed text-[var(--pf-muted)]">
                  <Info className="mt-0.5 h-3 w-3 flex-shrink-0" aria-hidden="true" />
                  In the live journey this is where the activity opens — a course player, a guided
                  conversation, a check, or the employer-owned task it names. In the preview nothing
                  opens and nothing is recorded.
                </p>
              </section>
            )}

            {chapter.theater && !previewOnly && (
              <div className="mt-3">
                <DecisionTheater theater={chapter.theater} />
              </div>
            )}

            {chapter.state === "done" && (
              <div className="mt-3">
                <ChapterRecap
                  chapter={chapter}
                  journeyKey={journey.key}
                  nextChapter={nextChapter && nextChapter.state !== "future" ? nextChapter : null}
                />
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-sm">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                This chapter
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pf-text)]">
                {chapter.summary}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      chapter.state === "done" ? "bg-emerald-500" : "bg-[#0202ff]"
                    )}
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-bold tabular-nums text-[var(--pf-muted)]">
                  {progress.percent}%
                </span>
              </div>

              <div className="mt-3 border-t border-[var(--pf-soft-border)] pt-3">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                  Chapters
                </p>
                <ul className="mt-1.5 space-y-1">
                  {journey.chapters.map((entry) => (
                    <li key={entry.key}>
                      <Link
                        to={`/journey-preview/${journey.key}/${entry.key}`}
                        aria-current={entry.key === chapter.key ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-[12px] font-semibold transition-colors",
                          entry.key === chapter.key
                            ? "bg-[var(--pf-soft)] text-[var(--pf-text)]"
                            : "text-[var(--pf-muted)] hover:bg-[var(--pf-panel)] hover:text-[var(--pf-text)]"
                        )}
                      >
                        <span className="truncate">{entry.label}</span>
                        <span
                          className={cn(
                            "h-1.5 w-1.5 flex-shrink-0 rounded-full",
                            entry.state === "done"
                              ? "bg-emerald-500"
                              : entry.state === "current"
                                ? "bg-[#0202ff]"
                                : "bg-[var(--pf-border)]"
                          )}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, PlayCircle, Sparkles } from "lucide-react";
import PreviewBanner from "@/components/living-journey/PreviewBanner";
import PreviewClosed from "@/components/living-journey/PreviewClosed";
import { HOME_SHELVES, JOURNEY_FIXTURES } from "@/lib/livingJourney/fixtures";
import { chaptersWithState, journeyProgress, nextAction } from "@/lib/livingJourney/chapterState";
import { enableLivingJourneyPreview, livingJourneyPreviewEnabled } from "@/lib/livingJourney/flag";
import { useAuth } from "@/lib/AuthContext";

/**
 * The preview's Journey Home: the same shelves the learner already has —
 * journeys, courses, experiences — but with the journey leading and the next
 * useful step already picked out. Sample data only.
 */
export default function LivingJourneyHome() {
  const [enabled, setEnabled] = useState(() => livingJourneyPreviewEnabled());
  const { user } = useAuth();
  const firstName = (user?.full_name || "").split(" ")[0];

  const journeys = useMemo(
    () =>
      JOURNEY_FIXTURES.map((journey) => ({
        ...journey,
        chapters: chaptersWithState(journey),
        progress: journeyProgress(journey),
        next: nextAction(journey),
      })),
    []
  );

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

  const lead = journeys[0];

  return (
    <div className="pf-canvas min-h-screen pb-16">
      <PreviewBanner onExit={() => setEnabled(false)} />

      <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8">
        <header>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--pf-muted)]">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--pf-text)] sm:text-[32px]">
            {firstName ? `Your development, ${firstName}` : "Your development"}
          </h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-[var(--pf-muted)]">
            Journeys, courses and experiences in one place — with the next useful step already chosen.
          </p>
        </header>

        {lead?.next && (
          <Link
            to={`/journey-preview/${lead.key}/${lead.next.chapter.key}`}
            className="group mt-5 block overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm transition-colors hover:border-[var(--pf-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pf-accent)]">
                  <Compass className="h-3 w-3" aria-hidden="true" />
                  Next up
                </p>
                <h2 className="mt-1 text-[19px] font-extrabold leading-snug tracking-tight text-[var(--pf-text)]">
                  {lead.next.step.title}
                </h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pf-muted)]">
                  {lead.title} · {lead.next.chapter.label} · {lead.next.step.subtitle}
                </p>
              </div>
              <span className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full bg-[#0202ff] px-4 py-2 text-[12px] font-bold text-white transition-colors group-hover:bg-[#0101dd]">
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Continue
              </span>
            </div>
          </Link>
        )}

        {/* Journeys */}
        <section className="mt-8" aria-labelledby="shelf-journeys">
          <div className="flex items-end justify-between gap-3">
            <h2
              id="shelf-journeys"
              className="text-[15px] font-extrabold tracking-tight text-[var(--pf-text)]"
            >
              Your journeys
            </h2>
            <p className="text-[11.5px] text-[var(--pf-muted)]">Chapter by chapter</p>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {journeys.map((journey) => (
              <Link
                key={journey.key}
                to={`/journey-preview/${journey.key}`}
                className="group overflow-hidden rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm transition-colors hover:border-[var(--pf-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-4 py-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                    {journey.tenant} · {journey.roleWorld}
                  </span>
                  <span className="text-[10.5px] font-bold tabular-nums text-[var(--pf-muted)]">
                    {journey.progress.percent}%
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-[15px] font-extrabold leading-snug tracking-tight text-[var(--pf-text)]">
                    {journey.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--pf-muted)]">
                    {journey.description}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                      <div
                        className="h-full rounded-full bg-[#0202ff]"
                        style={{ width: `${journey.progress.percent}%` }}
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--pf-text)]">
                      Open
                      <ArrowRight
                        className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Courses and experiences */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {[
            { id: "shelf-courses", title: "Courses", rows: HOME_SHELVES.courses },
            { id: "shelf-experiences", title: "Experiences", rows: HOME_SHELVES.experiences },
          ].map((shelf) => (
            <section key={shelf.id} aria-labelledby={shelf.id}>
              <h2
                id={shelf.id}
                className="text-[15px] font-extrabold tracking-tight text-[var(--pf-text)]"
              >
                {shelf.title}
              </h2>
              <ul className="mt-3 space-y-2">
                {shelf.rows.map((row) => (
                  <li
                    key={row.title}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold leading-snug text-[var(--pf-text)]">
                        {row.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[var(--pf-muted)]">{row.meta}</p>
                    </div>
                    <span className="flex-shrink-0 rounded-full border border-[var(--pf-border)] bg-[var(--pf-panel)] px-2 py-0.5 text-[10px] font-bold text-[var(--pf-muted)]">
                      {row.status}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-8 flex items-start gap-1.5 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-3.5 py-3 text-[11.5px] leading-relaxed text-[var(--pf-muted)]">
          <Sparkles className="mt-0.5 h-3 w-3 flex-shrink-0" aria-hidden="true" />
          This is the prototype of the new experience. Every journey, step and status on this page is
          sample content, shown so the shape can be reviewed before anything is connected.
        </p>
      </div>
    </div>
  );
}
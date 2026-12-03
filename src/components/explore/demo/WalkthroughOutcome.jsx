import React from "react";
import { ArrowLeft, CalendarDays, Repeat2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

const DEMO_URL = "https://cal.com/curiosityled/bookdemo";

/**
 * The last page of the run: what the visitor just walked, and the invitation to
 * see it on their own roles rather than on this illustrative dataset.
 */
export default function WalkthroughOutcome({ prototype, steps = [], onRestart, onExit }) {
  const acts = [];
  steps.forEach((step) => {
    if (step.actTitle && !acts.some((a) => a.title === step.actTitle)) {
      acts.push({ title: step.actTitle, act: step.act });
    }
  });

  const covered = [...new Set(steps.map((step) => step.beat || step.feature).filter(Boolean))];
  const flags = steps.filter((step) => step.flag);

  return (
    <div className="lead-canvas min-h-screen px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          End of the walkthrough · {prototype?.label}
        </p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-[1.1] tracking-tight text-[var(--ld-text)] sm:text-[36px]">
          Grow great managers
          <br className="hidden sm:block" /> in the flow of work.
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-[1.65] text-[var(--ld-text)]">
          You have just walked {acts.length} acts of the working product. The next step is a real
          conversation: thirty minutes, your roles, your check-in questions, and the managers you
          would start with.
        </p>

        <LeadCard className="mt-6 p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ld-muted)]">
            Schedule a demo
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[var(--ld-text)]">
            We will run the same walkthrough on your org chart — your titles, your KPIs, and the
            frontline roles that would never log in.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href={DEMO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Schedule a demo
            </a>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ld-border)] px-4 py-2.5 text-[13px] font-semibold text-[var(--ld-text)] transition-colors hover:bg-[var(--ld-panel)]"
            >
              <Repeat2 className="h-3.5 w-3.5" />
              Walk it again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-[var(--ld-muted)] transition-colors hover:text-[var(--ld-text)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to the site
            </button>
          </div>
          <p className="mt-2.5 text-[11px] text-[var(--ld-muted)]">
            No account needed. A real conversation, not a slide deck.
          </p>
        </LeadCard>

        <div className="mt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ld-muted)]">
            The {acts.length} acts
          </p>
          <div className="mt-2 space-y-1.5">
            {acts.map((act, i) => (
              <div
                key={act.title}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--ld-border)] bg-[var(--ld-surface)] px-3 py-2"
              >
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <p className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[var(--ld-text)]">
                  {act.title}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {covered.map((item) => (
            <span
              key={item}
              className="rounded-full bg-[var(--ld-panel)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--ld-muted)]"
            >
              {item}
            </span>
          ))}
        </div>

        {flags.length > 0 && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              Flagged to build
            </p>
            <ul className="mt-1.5 space-y-1">
              {flags.map((step, i) => (
                <li key={i} className="text-[11.5px] leading-[1.5] text-amber-900">
                  <span className="font-semibold">{step.beat || step.feature}:</span> {step.flag.text}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-5 text-[11px] leading-[1.5] text-[var(--ld-muted)]">
          The data in this walkthrough is illustrative. Nothing here reads or changes a real
          organisation.
        </p>
      </div>
    </div>
  );
}
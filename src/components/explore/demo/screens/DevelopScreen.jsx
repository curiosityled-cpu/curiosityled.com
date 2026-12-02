import React from "react";
import { ArrowRight, ArrowUpRight, Check, Clock3, Lock, Play, Sparkles } from "lucide-react";
import DevHomeHeader from "@/components/development-home/DevHomeHeader";
import MomentumCard from "@/components/development-home/MomentumCard";
import { DevSection } from "@/components/development-home/DevSection";
import DemoControl from "@/components/explore/demo/DemoControl";

const MODULES = [
  { title: "Your first shift", state: "done", mins: 6 },
  { title: "Reading the pick sheet", state: "done", mins: 8 },
  { title: "When a load is late", state: "active", mins: 7 },
  { title: "Escalating without blame", state: "locked", mins: 9 },
  { title: "Week one knowledge check", state: "locked", mins: 5 },
];

const JOURNEYS = [
  {
    title: "Warehouse associate · week one",
    meta: "Module 3 of 5",
    progress: 40,
    next: "When a load is late · 7 min",
    active: true,
  },
  {
    title: "Shift lead readiness",
    meta: "Module 1 of 4",
    progress: 15,
    next: "Reading a short-staffed board · 9 min",
  },
  {
    title: "Handling a customer delay",
    meta: "Not started",
    progress: 0,
    next: "Starts after week one",
  },
];

export default function DevelopScreen({ step, activeAction, onAction, onInert }) {
  if (step?.variant === "lesson") {
    return (
      <div>
        <DevHomeHeader activeJourneys={1} activeLearning={2} firstName="Ruby" />

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--pf-muted)]">
              Week one · Module 3 of 5
            </p>
            <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--pf-text)]">
              When a load is late
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--pf-muted)]">
              <Clock3 className="h-3.5 w-3.5" /> 7 min · 4 questions
            </p>

            <p className="mt-4 text-[13px] font-semibold text-[var(--pf-text)]">What good looks like</p>
            <ul className="mt-2 space-y-2">
              {[
                "Log the delay against the load, not against the driver.",
                "Tell the pick line before 09:00, so the run order can change.",
                "Escalate only if the delay pushes past the cut-off.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                  <span className="text-[12.5px] leading-[1.5] text-[var(--pf-text)]">{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 rounded-xl bg-[var(--pf-soft)] px-3 py-2.5">
              <p className="text-[11.5px] leading-[1.5] text-[var(--pf-muted)]">
                A load is two hours late and the pick line has not been told. What do you do first?
              </p>
            </div>

            <div className="mt-4 flex justify-end">
              <DemoControl
                id="take-check"
                activeAction={activeAction}
                onAction={onAction}
                onInert={onInert}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0202ff] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#0101dd]"
              >
                Take the knowledge check
                <ArrowRight className="h-3.5 w-3.5" />
              </DemoControl>
            </div>
          </section>

          <div className="space-y-4">
            <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
                Why this module
              </p>
              <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[var(--pf-text)]">
                Two of the last five starters got stuck here. It is the first moment the job asks for
                a judgement call rather than a task.
              </p>
            </section>

            <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
                <div>
                  <p className="text-[12.5px] font-bold text-[var(--pf-text)]">Practise next</p>
                  <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--pf-muted)]">
                    Six minutes with Atreus on the late-load conversation, before the floor hands
                    you one.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <DevHomeHeader activeJourneys={1} activeLearning={2} firstName="Ruby" />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <section className="relative h-full overflow-hidden rounded-[24px] bg-[#0202ff] p-6 text-white shadow-[0_16px_36px_rgba(2,2,255,0.22)] sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2222ff] via-[#0202ff] to-[#0404b4]" />
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">
                  Pick up where you left off
                </p>
                <span className="hidden h-11 w-11 flex-shrink-0 place-items-center rounded-full border border-white/30 bg-white/10 sm:grid">
                  <ArrowUpRight className="h-5 w-5 text-white" />
                </span>
              </div>

              <h2 className="mt-3 max-w-[520px] text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white sm:text-[30px]">
                When a load is late
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/75">
                <span className="font-semibold uppercase tracking-[0.1em] text-white/65">
                  Journey
                </span>
                <span>Module 3 of 5 · 7 min</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/25 px-2 py-0.5 text-[11px]">
                  <Clock3 className="h-3 w-3" /> Due Friday
                </span>
              </div>

              <div className="mt-auto pt-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                    <span className="block h-full rounded-full bg-white" style={{ width: "40%" }} />
                  </span>
                  <span className="text-xs font-bold text-white">40%</span>
                </div>

                <DemoControl
                  id="open-journey"
                  activeAction={activeAction}
                  onAction={onAction}
                  onInert={onInert}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0202ff] hover:-translate-y-0.5"
                >
                  Resume journey
                  <ArrowUpRight className="h-4 w-4" />
                </DemoControl>
              </div>
            </div>
          </section>
        </div>

        <MomentumCard
          completed={2}
          total={5}
          nextTitle="When a load is late"
          overdue={0}
          sessionsThisWeek={2}
        />
      </div>

      <div className="mt-8">
        <DevSection
          title="My journeys"
          subtitle="Multi-step paths — resume where you left off."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEYS.map((journey) => (
              <div
                key={journey.title}
                className="rounded-[16px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                  {journey.meta}
                </p>
                <p className="mt-1 text-[13.5px] font-bold leading-snug text-[var(--pf-text)]">
                  {journey.title}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                  <div
                    className="h-full rounded-full bg-[#0202ff]"
                    style={{ width: `${journey.progress}%` }}
                  />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--pf-muted)]">
                  {journey.active ? (
                    <Play className="h-3 w-3 text-[#0202ff]" />
                  ) : journey.progress === 0 ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    <ArrowRight className="h-3 w-3" />
                  )}
                  {journey.next}
                </p>
              </div>
            ))}
          </div>
        </DevSection>
      </div>
    </div>
  );
}
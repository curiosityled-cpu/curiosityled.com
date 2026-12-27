import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PHASES, phaseTotals } from "@/lib/firstYearJourneys";
import MilestoneCard from "./MilestoneCard";

export default function PhasePanel({ profile, phaseIndex, onPhaseChange }) {
  const phase = PHASES[phaseIndex];
  const milestones = profile.phases[phase.key] ?? [];
  const totals = phaseTotals(profile, phase.key);

  return (
    <section className="mt-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0202ff]">
              {phase.label} · {phase.range}
            </p>
            <h2 className="mt-2 text-xl leading-snug text-stone-900">{phase.question}</h2>
          </div>
          <div className="flex flex-wrap gap-4 text-[12px] text-stone-600">
            <span>
              <span className="font-bold text-stone-900">{totals.delivered}</span> delivered
            </span>
            <span>
              <span className="font-bold text-stone-900">{totals.tracked}</span> tracked
            </span>
            <span>
              <span className="font-bold text-stone-900">{totals.linked}</span> linked
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {milestones.map((milestone) => (
          <MilestoneCard key={milestone.title} milestone={milestone} />
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onPhaseChange(Math.max(0, phaseIndex - 1))}
          disabled={phaseIndex === 0}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          {phaseIndex === 0 ? "Start" : PHASES[phaseIndex - 1].label}
        </button>
        <span className="text-[12px] font-medium text-stone-500">
          {phaseIndex + 1} of {PHASES.length}
        </span>
        <button
          type="button"
          onClick={() => onPhaseChange(Math.min(PHASES.length - 1, phaseIndex + 1))}
          disabled={phaseIndex === PHASES.length - 1}
          className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {phaseIndex === PHASES.length - 1 ? "End of year" : PHASES[phaseIndex + 1].label}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
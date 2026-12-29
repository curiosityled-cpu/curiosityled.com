import React from "react";
import { ArrowRight, Brain, CheckCircle2, Compass, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { groupStepsBySection, stepIsDone } from "@/lib/journeyProgress";
import JourneyMissions from "./JourneyMissions";
import JourneyRewards from "./JourneyRewards";
import JourneyTeamsNudge from "./JourneyTeamsNudge";

const KIND_CTA = {
  resource: "Open this step",
  course: "Open the course",
  module: "Start the conversation",
  signal: "Start the activity",
  experience: "Open this experience",
};

/** The journey's context column: what's next, what's left, and what it earns. */
export default function JourneySidePanel({
  journey,
  steps = [],
  progressMap = {},
  missions = [],
  nextStep,
  percent = 0,
  doneRequired = 0,
  requiredTotal = 0,
  isComplete = false,
  onSelectStep,
  onAskAtreus,
}) {
  const milestones = groupStepsBySection(steps, journey?.sections).filter(
    (group) => group.section
  );
  const competencies = journey?.target_competencies || [];

  return (
    <div className="space-y-5">
      {/* What to do next */}
      <div className="rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)]">
        <div className="flex items-center gap-2">
          <Compass className="h-3.5 w-3.5 text-[#0202ff] dark:text-blue-300" />
          <h3 className="text-[13px] font-bold text-[var(--pf-text)]">
            {isComplete ? "Path complete" : "Next action"}
          </h3>
        </div>

        {isComplete ? (
          <div className="mt-2.5">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Every required step is done
            </p>
            <p className="mt-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
              Revisit any step from the path — your progress stays as it is.
            </p>
          </div>
        ) : nextStep ? (
          <div className="mt-2.5">
            <p className="text-[13px] font-bold leading-snug text-[var(--pf-text)]">
              {nextStep.title}
            </p>
            <p className="mt-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
              {requiredTotal > 0
                ? `${doneRequired} of ${requiredTotal} required steps done · ${percent}%`
                : "The first step on your path"}
            </p>
            <button
              type="button"
              onClick={() => onSelectStep?.(nextStep.key)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0202ff] px-3.5 py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#0101dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              {KIND_CTA[nextStep.kind] || "Open this step"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <p className="mt-2.5 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
            Nothing is open right now. Complete the earlier steps to unlock the rest of the path.
          </p>
        )}
      </div>

      {/* Missions */}
      <div className="rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)]">
        <JourneyMissions missions={missions} onSelectStep={onSelectStep} />
      </div>

      {/* Objectives — the journey's own milestones */}
      {milestones.length > 0 && (
        <div className="rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)]">
          <h3 className="text-[13px] font-bold text-[var(--pf-text)]">Objectives</h3>
          <p className="mt-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
            What this journey is building, milestone by milestone.
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {milestones.map((group) => {
              const done = group.steps.filter((step) => stepIsDone(step, progressMap)).length;
              const finished = done === group.steps.length;
              return (
                <li key={group.section.key} className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full",
                      finished ? "bg-emerald-500" : "bg-[var(--pf-dash)]"
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-[12px] font-semibold leading-snug",
                        finished ? "text-[var(--pf-muted)]" : "text-[var(--pf-text)]"
                      )}
                    >
                      {group.section.label}
                    </span>
                    {group.section.range && (
                      <span className="block text-[10px] uppercase tracking-wider text-[var(--pf-muted)]">
                        {group.section.range}
                      </span>
                    )}
                  </span>
                  <span className="flex-shrink-0 text-[10px] font-bold tabular-nums text-[var(--pf-muted)]">
                    {done}/{group.steps.length}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Skills */}
      {competencies.length > 0 && (
        <div className="rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)]">
          <h3 className="text-[13px] font-bold text-[var(--pf-text)]">Skills</h3>
          <p className="mt-1 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
            The capabilities this journey practises.
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {competencies.map((competency) => (
              <li
                key={competency}
                className="rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-2 py-0.5 text-[11px] text-[var(--pf-muted)]"
              >
                {competency}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Rewards */}
      <div className="rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)]">
        <JourneyRewards journeyId={journey?.id} isComplete={isComplete} />
      </div>

      {/* Reactive touchpoints: Atreus here, Teams when the account has it */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => onAskAtreus?.(nextStep)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3.5 py-2.5 text-[12px] font-bold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
        >
          <Brain className="h-3.5 w-3.5 text-[#0202ff] dark:text-blue-300" />
          Talk this through with Atreus
        </button>
        <JourneyTeamsNudge journey={journey} nextStep={nextStep} />
      </div>
    </div>
  );
}
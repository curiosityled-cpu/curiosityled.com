import React from "react";
import { Compass, Target, UserMinus } from "lucide-react";

function Row({ icon: Icon, tone, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className={`mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-lg ${tone}`}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--pf-muted)]">{label}</p>
        <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--pf-text)]">{value}</p>
      </div>
    </div>
  );
}

/**
 * The team's equivalent of the momentum card: how much of the development
 * assigned across the reporting line is done, and where it has stalled.
 */
export default function TeamMomentumCard({
  peopleCount = 0,
  started = 0,
  completed = 0,
  inProgressJourneys = 0,
  assessmentAvg = null,
  noActivity = 0,
}) {
  const percent = started ? Math.round((completed / started) * 100) : 0;

  return (
    <section className="flex h-full flex-col rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold text-[var(--pf-text)]">Your team's momentum</h2>
        <span className="text-xs font-semibold text-[var(--pf-muted)]">
          {completed} of {started}
        </span>
      </div>

      <p className="mt-1 text-xs text-[var(--pf-muted)]">
        {peopleCount === 1 ? "1 person in your line" : `${peopleCount} people in your line`}
        {started
          ? ` · ${percent}% of the development they started is complete.`
          : " · no development activity on record yet."}
      </p>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--pf-soft)]">
        <div className="h-full rounded-full bg-[#0202ff]" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-5 flex flex-1 flex-col gap-4">
        <Row
          icon={Compass}
          tone="bg-[#0202ff]/10 text-[#0202ff]"
          label="Journeys"
          value={
            inProgressJourneys
              ? `${inProgressJourneys} ${inProgressJourneys === 1 ? "journey" : "journeys"} in progress`
              : "No journeys in progress"
          }
        />
        <Row
          icon={Target}
          tone="bg-[#3B7890]/15 text-[#3B7890] dark:text-[#6fb4cd]"
          label="Assessments"
          value={assessmentAvg != null ? `${assessmentAvg}% average score` : "None scored yet"}
        />
        <Row
          icon={UserMinus}
          tone={
            noActivity
              ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
              : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
          }
          label="Needs a nudge"
          value={
            noActivity
              ? `${noActivity} ${noActivity === 1 ? "person has" : "people have"} nothing started`
              : "Everyone has started"
          }
        />
      </div>
    </section>
  );
}
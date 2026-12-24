import React, { useState } from "react";
import { Maximize2, Users } from "lucide-react";
import { DevEmpty, DevRowsSkeleton } from "./DevSection";
import TeamTree from "@/components/team/TeamTree";
import TeamDetailDialog from "@/components/team/TeamDetailDialog";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/** One person's development, read the same way whether they log in or not. */
function growthOf(node) {
  const growth = node.growth || {};
  return {
    started: node.learner_progress?.started ?? growth.learning?.started ?? 0,
    completed: node.learner_progress?.completed ?? growth.learning?.completed ?? 0,
    journeys: node.journeys?.enrolled ?? growth.journeys?.enrolled ?? 0,
    assessment: node.assessments?.latest_overall_pct ?? growth.assessment ?? null,
  };
}

/** The three numbers that say whether someone's development is moving. */
function GrowthSignals({ node }) {
  const growth = growthOf(node);
  const percent = growth.started ? Math.round((growth.completed / growth.started) * 100) : 0;

  return (
    <>
      <div className="hidden text-right sm:block">
        <p className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Learning</p>
        <p className="text-[12px] font-semibold tabular-nums text-foreground">
          {growth.started ? `${growth.completed}/${growth.started}` : "—"}
        </p>
      </div>
      <div className="hidden text-right sm:block">
        <p className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Journeys</p>
        <p className="text-[12px] font-semibold tabular-nums text-foreground">
          {growth.journeys || "—"}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Assessment</p>
        <p className="text-[12px] font-semibold tabular-nums text-foreground">
          {growth.assessment != null ? `${growth.assessment}%` : "—"}
        </p>
      </div>
      <div className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted md:block">
        <div className="h-full rounded-full bg-[#0202ff]" style={{ width: `${percent}%` }} />
      </div>
    </>
  );
}

/** One person's row, for a scope that has no reporting lines to draw yet. */
function PersonRow({ person }) {
  const percent = person.started
    ? Math.round((person.completed / person.started) * 100)
    : 0;

  return (
    <li className="rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-[#3B7890]/15 text-[11px] font-bold text-[#3B7890] dark:text-[#6fb4cd]">
          {initials(person.name) || <Users className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[var(--pf-text)]">{person.name}</p>
          <p className="truncate text-[11px] text-[var(--pf-muted)]">
            {person.role || "No role recorded"}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-3 text-right">
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Learning</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.started ? `${person.completed}/${person.started}` : "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Journeys</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.journeys.enrolled || "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Assessment</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.assessment != null ? `${person.assessment}%` : "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
        <div className="h-full rounded-full bg-[#0202ff]" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

/**
 * Everyone in the reporting line and where their development stands — drawn as
 * the same reporting tree the Team surface uses, so a leader reads one shape
 * everywhere: their directs at the top, the rollup nested beneath them.
 */
export default function TeamGrowthPeople({ nodes = [], people = [], loading = false }) {
  if (loading) return <DevRowsSkeleton rows={4} />;

  if (!nodes.length && !people.length) {
    return (
      <DevEmpty
        icon={Users}
        title="No one reports to you yet"
        text="When people join your reporting line, their journeys, courses and assessments appear here."
      />
    );
  }

  if (nodes.length) {
    return (
      <div className="max-h-[460px] overflow-y-auto rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-2 py-1.5 pr-1">
        <TeamTree nodes={nodes} signals={(node) => <GrowthSignals node={node} />} />
      </div>
    );
  }

  return (
    <ul className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
      {people.map((person) => (
        <PersonRow key={person.email} person={person} />
      ))}
    </ul>
  );
}
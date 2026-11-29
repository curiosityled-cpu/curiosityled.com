/**
 * TeamOutcomesCard — the team's KPIs and goals read as a scorecard, the
 * counterpart of the person's own "Outcomes" card: how the team's outcomes
 * stand, and where each person's goals sit. Read-only.
 */
import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Progress } from "@/components/ui/progress";
import KpiStatusRow from "./KpiStatusRow";

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value ?? 0)));

function GoalSummaryRow({ goals }) {
  return (
    <div className="py-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground">Completed</p>
        <span className="flex-shrink-0 text-[10px] text-muted-foreground tabular-nums">
          {goals.completed} of {goals.total}
        </span>
      </div>
      <Progress value={clamp(goals.completion_pct)} className="h-1" />
      <p className="mt-1 text-[10px] text-muted-foreground">
        {goals.in_progress} in progress · {clamp(goals.completion_pct)}% complete
      </p>
    </div>
  );
}

function MemberGoalRow({ member }) {
  const goals = member.goals || {};
  const pct = clamp(goals.avg_progress);
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <div className="min-w-0">
        <p className="truncate text-xs text-foreground">{member.full_name || member.email}</p>
        <p className="text-[10px] text-muted-foreground">
          {goals.completed} of {goals.total} complete
        </p>
      </div>
      <div className="flex w-20 flex-shrink-0 items-center gap-1.5">
        <Progress value={pct} className="h-1" />
        <span className="text-[10px] tabular-nums text-muted-foreground">{pct}%</span>
      </div>
    </div>
  );
}

function ScoreSection({ label, count, open, onToggle, children }) {
  return (
    <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left"
      >
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        <span className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground tabular-nums">{count}</span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
          )}
        </span>
      </button>
      {open && <div className="mt-1 divide-y divide-border/40">{children}</div>}
    </div>
  );
}

export default function TeamOutcomesCard({ rollup }) {
  const [open, setOpen] = useState({ kpi: true, goals: true });
  const toggle = (key) => setOpen((state) => ({ ...state, [key]: !state[key] }));

  const goals = rollup?.aggregates?.goals || { total: 0, completed: 0, in_progress: 0 };
  const kpis = rollup?.aggregates?.kpis || [];
  const membersWithGoals = (rollup?.members || []).filter(
    (member) => (member.goals?.total || 0) > 0
  );

  const sections = [
    {
      key: "kpi",
      label: "KPI",
      count: kpis.length,
      rows: kpis.map((kpi) => <KpiStatusRow key={kpi.id} kpi={kpi} />),
    },
    {
      key: "goals",
      label: "Goals",
      count: goals.total || 0,
      rows: [
        <GoalSummaryRow key="summary" goals={goals} />,
        ...membersWithGoals.map((member) => (
          <MemberGoalRow key={member.email} member={member} />
        )),
      ],
    },
  ].filter((section) => section.count > 0);

  return (
    <LeadCard padded={false} className="overflow-hidden">
      {sections.length === 0 ? (
        <div className="px-5 py-5">
          <p className="text-sm font-semibold text-foreground">No outcomes yet</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            When your team sets a KPI, goal or OKR, its progress shows up here.
          </p>
        </div>
      ) : (
        <div className="space-y-4 px-5 pb-4 pt-4">
          {sections.map((section) => (
            <ScoreSection
              key={section.key}
              label={section.label}
              count={section.count}
              open={open[section.key]}
              onToggle={() => toggle(section.key)}
            >
              {section.rows}
            </ScoreSection>
          ))}
        </div>
      )}
    </LeadCard>
  );
}
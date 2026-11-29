/**
 * MyGoalsCard — the outcomes the signed-in person owns, read as a scorecard:
 * one collapsible section per kind (KPIs, Goals, OKRs), each showing only what
 * the person actually has. Read-only: editing stays in My Performance.
 */
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  ChevronUp,
  ChevronRight,
} from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Progress } from "@/components/ui/progress";

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value ?? 0)));

const DIRECTION_ICONS = {
  higher_better: { icon: TrendingUp, color: "text-emerald-600" },
  lower_better: { icon: TrendingDown, color: "text-blue-600" },
  maintain: { icon: Minus, color: "text-amber-600" },
};

function KpiRow({ kpi }) {
  const hasValues = kpi.current_value != null && kpi.target_value != null;
  const dir = DIRECTION_ICONS[kpi.direction] || DIRECTION_ICONS.higher_better;
  const Icon = dir.icon;
  const onTrack =
    hasValues &&
    (kpi.direction === "lower_better"
      ? kpi.current_value <= kpi.target_value
      : kpi.direction === "maintain"
        ? Math.abs(kpi.current_value - kpi.target_value) <= kpi.target_value * 0.05
        : kpi.current_value >= kpi.target_value);

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <Icon className={`h-3 w-3 flex-shrink-0 ${dir.color}`} />
        <p className="truncate text-xs text-foreground">{kpi.title}</p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-1.5">
        {hasValues && (
          <>
            <span
              className={`text-[10px] font-semibold ${
                onTrack ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {kpi.current_value}
              {kpi.unit}
            </span>
            <span className="text-[10px] text-muted-foreground">
              / {kpi.target_value}
              {kpi.unit}
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                onTrack
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-amber-50 text-amber-600"
              }`}
            >
              {onTrack ? "On" : "Off"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function ProgressRow({ item }) {
  const pct = clamp(item.progress);
  return (
    <div className="py-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-foreground">{item.title}</p>
        <span className="flex-shrink-0 text-[10px] text-muted-foreground tabular-nums">
          {pct}%
        </span>
      </div>
      <Progress value={pct} className="h-1" />
      {item.timeframe_end && (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Due {String(item.timeframe_end).slice(0, 10)}
        </p>
      )}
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

export default function MyGoalsCard({ goals = [], kpis = [] }) {
  const [open, setOpen] = useState({ kpi: true, goals: true, okrs: true });
  const toggle = (key) => setOpen((state) => ({ ...state, [key]: !state[key] }));

  const okrs = goals.filter((goal) => goal.goal_type === "okr_objective");
  const plainGoals = goals.filter((goal) => goal.goal_type !== "okr_objective");

  const sections = [
    {
      key: "kpi",
      label: "KPI",
      count: kpis.length,
      rows: kpis.map((kpi) => <KpiRow key={kpi.id} kpi={kpi} />),
    },
    {
      key: "goals",
      label: "Goals",
      count: plainGoals.length,
      rows: plainGoals.map((goal) => <ProgressRow key={goal.id} item={goal} />),
    },
    {
      key: "okrs",
      label: "OKRs",
      count: okrs.length,
      rows: okrs.map((goal) => <ProgressRow key={goal.id} item={goal} />),
    },
  ].filter((section) => section.count > 0);

  return (
    <LeadCard padded={false} className="overflow-hidden">
      <div className="h-0.5 w-full bg-[#0202ff]" />

      {sections.length === 0 ? (
        <div className="px-5 py-5">
          <p className="text-sm font-semibold text-foreground">No outcomes yet</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Set a KPI, goal or OKR and its progress shows up here.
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

      <div className="border-t border-[var(--ld-border)] px-5 py-3">
        <Link
          to="/my-performance"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0202ff]"
        >
          Open my performance <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </LeadCard>
  );
}
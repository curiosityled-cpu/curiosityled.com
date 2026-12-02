import React from "react";
import { AlertCircle, ArrowRight, ShieldCheck, TrendingUp } from "lucide-react";
import LeadSection from "@/components/lead/ui/LeadSection";
import DemoControl from "@/components/explore/demo/DemoControl";

const SITES = [
  { name: "Warehouse B", value: 72, load: "High" },
  { name: "Warehouse A", value: 54, load: "Steady" },
  { name: "Customer care", value: 66, load: "Rising" },
  { name: "Returns", value: 41, load: "Steady" },
];

const STARTERS = [
  { name: "Ruby Adams", progress: 100, note: "Journey complete" },
  { name: "Kai Mensah", progress: 80, note: "On lesson 4 of 5" },
  { name: "Nadia Haddad", progress: 60, note: "Stuck on the load module" },
  { name: "Owen Price", progress: 40, note: "Not started week one" },
];

function Header({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
          {title}
        </h1>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export default function InsightsScreen({ step, activeAction, onAction, onInert }) {
  if (step?.variant === "progress") {
    return (
      <div className="space-y-4">
        <Header
          title="Cohort progress · Week one"
          subtitle="40 starters a year. Completion and the point of friction, not just a percentage."
          action={
            <span className="flex-shrink-0 rounded-full bg-[#0202ff]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0202ff]">
              4 active starters
            </span>
          }
        />

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Average completion", value: "70%" },
            { label: "Stuck this week", value: "1" },
            { label: "Time to first module", value: "1.2 days" },
          ].map((tile) => (
            <div key={tile.label} className="ld-card p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
                {tile.label}
              </p>
              <p className="mt-1 text-[22px] font-bold leading-none text-[var(--ld-text)]">
                {tile.value}
              </p>
            </div>
          ))}
        </div>

        <LeadSection label="Where they got stuck" description="Named, because this is the manager's view.">
          <ul>
            {STARTERS.map((starter) => (
              <li
                key={starter.name}
                className="flex items-center gap-3 border-b border-[var(--ld-border)] px-5 py-3 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[var(--ld-text)]">
                    {starter.name}
                  </p>
                  <p className="truncate text-[11px] text-[var(--ld-muted)]">{starter.note}</p>
                </div>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--ld-panel)]">
                  <div
                    className={`h-full rounded-full ${
                      starter.progress === 100 ? "bg-emerald-500" : "bg-[#0202ff]"
                    }`}
                    style={{ width: `${starter.progress}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-[var(--ld-text)]">
                  {starter.progress}%
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-[var(--ld-border)] px-5 py-3">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--ld-muted)]">
              <AlertCircle className="h-3.5 w-3.5" /> 1 starter has not opened week one
            </span>
            <DemoControl
              id="finish"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ld-border)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--ld-text)] hover:bg-[var(--ld-panel)]"
            >
              Open the cohort
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadSection>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Header
        title="Leadership Intelligence Hub"
        subtitle="Analytics and strategic insights"
        action={
          <div className="inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-[var(--ld-border)] bg-[var(--ld-surface)] p-1 shadow-sm">
            <span className="rounded-full bg-[#0202ff] px-3 py-1.5 text-[11px] font-semibold text-white">
              Organisation
            </span>
            <span className="px-3 py-1.5 text-[11px] font-semibold text-[var(--ld-muted)]">Team</span>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Check-in completion", value: "88%" },
          { label: "Rising load", value: "6" },
          { label: "Conversations logged", value: "14" },
          { label: "Practice sessions", value: "62" },
        ].map((tile) => (
          <div key={tile.label} className="ld-card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
              {tile.label}
            </p>
            <p className="mt-1 text-[22px] font-bold leading-none text-[var(--ld-text)]">
              {tile.value}
            </p>
          </div>
        ))}
      </div>

      <LeadSection label="Load by site" description="Aggregated at site level. Names never leave the manager's view.">
        <div className="px-5 py-4">
          <ul className="space-y-2.5">
            {SITES.map((site) => (
              <li key={site.name} className="flex items-center gap-3">
                <span className="w-28 flex-shrink-0 truncate text-[12px] text-[var(--ld-text)]">
                  {site.name}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--ld-panel)]">
                  <div
                    className={`h-full rounded-full ${
                      site.value >= 66 ? "bg-amber-500" : "bg-emerald-500/80"
                    }`}
                    style={{ width: `${site.value}%` }}
                  />
                </div>
                <span className="w-14 text-right text-[10.5px] text-[var(--ld-muted)]">
                  {site.load}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#0202ff]/[0.04] px-3 py-2.5">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#0202ff]" />
            <p className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
              Site-level only. A site with fewer than five check-ins is not reported, and individual
              answers never appear here.
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--ld-border)] pt-3">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--ld-muted)]">
              <TrendingUp className="h-3.5 w-3.5" /> Rising load in Customer care, third week
            </span>
            <DemoControl
              id="finish"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ld-border)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--ld-text)] hover:bg-[var(--ld-panel)]"
            >
              Open the roll-up
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </div>
      </LeadSection>
    </div>
  );
}
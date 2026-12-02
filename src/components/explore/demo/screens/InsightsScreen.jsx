import React from "react";
import { ArrowRight, TrendingUp, AlertCircle, Quote, CalendarPlus } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";

const SITES = [
  { name: "Warehouse B", value: 72, load: "High" },
  { name: "Warehouse A", value: 54, load: "Steady" },
  { name: "Customer care", value: 66, load: "Rising" },
  { name: "Returns", value: 41, load: "Steady" },
];

const WEEK = [
  { day: "M", load: 3 },
  { day: "T", load: 3 },
  { day: "W", load: 4 },
  { day: "T", load: 5 },
  { day: "F", load: 5 },
  { day: "S", load: 4 },
  { day: "S", load: 5 },
];

const STARTERS = [
  { name: "Ruby Adams", progress: 100, note: "Journey complete" },
  { name: "Kai Mensah", progress: 80, note: "On lesson 4 of 5" },
  { name: "Nadia Haddad", progress: 60, note: "Stuck on the load module" },
  { name: "Owen Price", progress: 40, note: "Not started week one" },
];

function Shell({ eyebrow, title, sub, children }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-foreground">{title}</h1>
        {sub && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export default function InsightsScreen({ step, activeAction, onAction, onInert }) {
  const variant = step?.variant;

  if (variant === "trend") {
    return (
      <Shell
        eyebrow="Perform · Marcus Bell"
        title="Load has climbed for four days"
        sub="Check-ins, not a survey. Rated 1 to 5 each morning."
      >
        <LeadCard>
          <div className="flex items-end justify-between gap-1.5">
            {WEEK.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-24 w-full items-end">
                  <div
                    className={`w-full rounded-t-md ${
                      d.load >= 4 ? "bg-amber-500" : "bg-emerald-500/70"
                    }`}
                    style={{ height: `${(d.load / 5) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">{d.day}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2">
            <TrendingUp className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-700" />
            <p className="text-[11.5px] leading-[1.45] text-amber-800">
              Load up 2 points since Monday. Same week last month: steady at 3.
            </p>
          </div>
          <div className="mt-3 flex justify-end">
            <DemoControl
              id="open-brief"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Open the brief
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>
      </Shell>
    );
  }

  if (variant === "brief") {
    return (
      <Shell
        eyebrow="1:1 brief · Marcus Bell"
        title="Three ways in, from his own words"
        sub="Nothing to prepare. Drawn from his last four check-ins."
      >
        <LeadCard>
          <ul className="space-y-3">
            {[
              "“Two pickers short” appeared three mornings running.",
              "Load rose on the days he covered the late inbound.",
              "He has not taken a break before 13:00 since Monday.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2">
                <Quote className="mt-0.5 h-3 w-3 flex-shrink-0 text-muted-foreground" />
                <p className="text-[12.5px] leading-[1.5] text-foreground">{line}</p>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-lg border border-border px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Suggested opening
            </p>
            <p className="mt-0.5 text-[12px] text-foreground">
              “You flagged being short-staffed three mornings. What would take one thing off you
              this week?”
            </p>
          </div>
          <div className="mt-3 flex justify-end">
            <DemoControl
              id="book"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0101dd]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Book a 1:1
            </DemoControl>
          </div>
        </LeadCard>
      </Shell>
    );
  }

  if (variant === "progress") {
    return (
      <Shell
        eyebrow="Develop · Week one"
        title="Where the cohort actually got stuck"
        sub="Completion and the point of friction, not just a percentage."
      >
        <LeadCard padded={false} className="overflow-hidden">
          <ul className="divide-y divide-border">
            {STARTERS.map((s) => (
              <li key={s.name} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">{s.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{s.note}</p>
                </div>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
                  <div
                    className={`h-full rounded-full ${
                      s.progress === 100 ? "bg-emerald-500" : "bg-[#0202ff]"
                    }`}
                    style={{ width: `${s.progress}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-foreground">
                  {s.progress}%
                </span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <AlertCircle className="h-3.5 w-3.5" /> 1 starter has not opened week one
            </span>
            <DemoControl
              id="finish"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-semibold text-foreground hover:bg-muted"
            >
              Open the stuck point
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>
      </Shell>
    );
  }

  return (
    <Shell
      eyebrow="Insights · This week"
      title="Across four sites, without individual answers"
      sub="Aggregated at the site level. Names never leave the manager's view."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Check-in completion", value: "88%" },
          { label: "People with rising load", value: "6" },
          { label: "Conversations logged", value: "14" },
        ].map((tile) => (
          <LeadCard key={tile.label}>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {tile.label}
            </p>
            <p className="mt-1 text-[24px] font-bold leading-none text-foreground">{tile.value}</p>
          </LeadCard>
        ))}
      </div>

      <LeadCard>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          Load by site
        </p>
        <ul className="mt-3 space-y-2.5">
          {SITES.map((s) => (
            <li key={s.name} className="flex items-center gap-3">
              <span className="w-28 flex-shrink-0 truncate text-[12px] text-foreground">
                {s.name}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                <div
                  className={`h-full rounded-full ${
                    s.value >= 66 ? "bg-amber-500" : "bg-emerald-500/80"
                  }`}
                  style={{ width: `${s.value}%` }}
                />
              </div>
              <span className="w-14 text-right text-[10.5px] text-muted-foreground">{s.load}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-end border-t border-border pt-3">
          <DemoControl
            id="finish"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-muted"
          >
            Open the full roll-up
            <ArrowRight className="h-3.5 w-3.5" />
          </DemoControl>
        </div>
      </LeadCard>
    </Shell>
  );
}
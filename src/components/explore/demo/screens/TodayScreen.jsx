import React from "react";
import { ArrowRight, Lightbulb, Sparkles, Sun, Target, TrendingUp, Trophy } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import ZoneCard from "@/components/density/ZoneCard";
import DemoControl from "@/components/explore/demo/DemoControl";
import { DEMO_HERO } from "@/components/explore/demo/demoBrand";

const WEEK = [
  { d: "M", done: true },
  { d: "T", done: true },
  { d: "W", done: true },
  { d: "T", today: true },
  { d: "F" },
  { d: "S" },
  { d: "S" },
];

const KPIS = [
  { label: "Pick accuracy", value: "96.4%", target: "97%", on: false },
  { label: "Loads cleared", value: "82", target: "90", on: false },
  { label: "Open incidents", value: "1", target: "≤ 2", on: true },
];

export default function TodayScreen({ activeAction, onAction, onInert }) {
  const day = new Date()
    .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
    .toUpperCase();

  return (
    <div>
      {/* The Today hero, as it ships */}
      <section className="relative mb-5 overflow-hidden rounded-2xl shadow-lg" style={{ minHeight: "210px" }}>
        <div className="absolute inset-0">
          <img src={DEMO_HERO} alt="" className="h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/20" />

        <div className="relative z-10 flex min-h-[210px] flex-col justify-end px-6 py-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">{day}</p>

          <div className="mt-1.5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h1 className="max-w-[620px] text-[26px] font-extrabold leading-[1.05] tracking-[-0.02em] text-white sm:text-[34px]">
                Good morning, Priya.
              </h1>

              <div className="mt-3 flex items-center gap-1.5">
                {WEEK.map((d, i) => (
                  <span
                    key={i}
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                      d.today
                        ? "bg-white text-[#111]"
                        : d.done
                        ? "bg-white/30 text-white"
                        : "border border-white/25 text-white/50"
                    }`}
                  >
                    {d.d}
                  </span>
                ))}
              </div>

              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
                <Sparkles className="h-3 w-3 flex-shrink-0 text-amber-300" />
                Start with the morning check-in
              </div>
            </div>

            <div className="flex flex-shrink-0 items-end justify-end pb-0.5">
              <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full border-[3px] border-white/25 bg-black/30">
                <span className="text-[19px] font-extrabold leading-none text-white">12</span>
                <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-white/60">
                  streak
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <ZoneCard title="Today's rhythm" icon={Sun} iconColor="text-amber-500" accentColor="#e6843c">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Sun className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--ld-text)]">Morning check-in</p>
                <p className="text-[11px] text-[var(--ld-muted)]">5 measures · about 40 seconds</p>
              </div>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700">
                Due now
              </span>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--ld-muted)]">
              Energy, clarity, momentum, load and follow-through. Load is the one that carries the
              shift.
            </p>

            <DemoControl
              id="start-checkin"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Start morning check-in
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>

            <div className="rounded-xl border border-[var(--ld-border)] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
                Also in Teams
              </p>
              <p className="mt-1 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
                Atreus posts the same check-in to the shift channel at 5:45. Same record either way.
              </p>
            </div>
          </ZoneCard>

          <LeadCard>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
                <Target className="h-3.5 w-3.5" />
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ld-muted)]">
                Your Big 3
              </p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {[
                { title: "Clear the delayed loads before 11:00", tag: "Warehouse B" },
                { title: "Walk the floor with the new shift lead", tag: "People" },
                { title: "Send the pick-rate fix to ops", tag: "Carried over" },
              ].map((item, i) => (
                <li key={item.title} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border border-[var(--ld-border)] text-[10px] font-bold text-[var(--ld-muted)]">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium leading-snug text-[var(--ld-text)]">
                      {item.title}
                    </p>
                    <p className="text-[10.5px] text-[var(--ld-muted)]">{item.tag}</p>
                  </div>
                </li>
              ))}
            </ul>
          </LeadCard>
        </div>

        <div className="space-y-4">
          <LeadCard padded={false} className="overflow-hidden">
            <div className="h-0.5 w-full" style={{ backgroundColor: "#0202ff" }} />
            <div className="flex items-center gap-2.5 px-5 py-3.5">
              <Trophy className="h-4 w-4 flex-shrink-0 text-[#0202ff]" />
              <p className="flex-1 text-sm font-semibold text-[var(--ld-text)]">Talent Scorecard</p>
              <span className="text-[10px] font-medium text-[#0202ff]">All →</span>
            </div>
            <div className="space-y-1 border-t border-[var(--ld-border)] px-5 pb-4 pt-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
                KPI
              </p>
              {KPIS.map((kpi) => (
                <div key={kpi.label} className="flex items-center justify-between py-1.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <TrendingUp
                      className={`h-3 w-3 flex-shrink-0 ${
                        kpi.on ? "text-emerald-600" : "text-amber-600"
                      }`}
                    />
                    <p className="truncate text-xs text-[var(--ld-text)]">{kpi.label}</p>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-[var(--ld-text)]">{kpi.value}</span>
                    <span className="text-[10px] text-[var(--ld-muted)]">/ {kpi.target}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                        kpi.on ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                      }`}
                    >
                      {kpi.on ? "On" : "Off"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </LeadCard>

          <ZoneCard title="Reflect" icon={Lightbulb} iconColor="text-[var(--ld-purple)]" accentColor="#9c4de6">
            <p className="text-[13px] leading-relaxed text-[var(--ld-text)]">
              Load has been high three mornings this week. What would take one thing off the shift
              before Friday?
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[var(--ld-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--ld-muted)]">
                Ask Atreus
              </span>
              <span className="rounded-full border border-[var(--ld-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--ld-muted)]">
                Note it
              </span>
            </div>
          </ZoneCard>
        </div>
      </div>
    </div>
  );
}
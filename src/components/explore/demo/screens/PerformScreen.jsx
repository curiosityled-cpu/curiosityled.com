import React from "react";
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Quote,
  Users,
} from "lucide-react";
import PerformHero from "@/components/perform/PerformHero";
import ScopeSwitcher from "@/components/perform/ScopeSwitcher";
import LeadSection from "@/components/lead/ui/LeadSection";
import DemoControl from "@/components/explore/demo/DemoControl";

const SCOPES = [
  { id: "my", label: "My performance" },
  { id: "team", label: "Team" },
  { id: "checkins", label: "Check-ins" },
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

const ATTENTION = [
  {
    id: "marcus",
    icon: CalendarCheck,
    tone: "bg-amber-50 text-amber-600",
    title: "Marcus Bell — load high four days",
    meta: "Check-in today 05:52 · two pickers short",
    action: "open-person",
  },
  {
    id: "sam",
    icon: Users,
    tone: "bg-[#0202ff]/10 text-[#0202ff]",
    title: "Sam Whitfield has not checked in",
    meta: "Last check-in 2 days ago · Shift A",
  },
  {
    id: "review",
    icon: ClipboardCheck,
    tone: "bg-red-50 text-red-600",
    title: "H2 review due Friday",
    meta: "Manager stage · 3 of 14 complete",
  },
];

const OUTCOMES = [
  { label: "Pick accuracy", value: 62 },
  { label: "Loads cleared before cut-off", value: 78 },
  { label: "Absence below plan", value: 44 },
];

export default function PerformScreen({ step, activeAction, onAction, onInert }) {
  if (step?.variant === "person") {
    return (
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <ChevronLeft className="h-3.5 w-3.5" />
          Team
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-[13px] font-bold text-amber-700">
              MB
            </span>
            <div>
              <h1 className="text-[24px] font-bold leading-tight text-foreground">Marcus Bell</h1>
              <p className="text-xs text-muted-foreground">
                Logistics operations tracking rep · Shift A · 3 years
              </p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
            Load high 4 days
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <LeadSection
            label="Load, last seven days"
            description="Rated 1–5 each morning. Amber from 4."
          >
            <div className="px-5 py-4">
              <div className="flex items-end gap-1.5">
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
              <p className="mt-3 text-[11.5px] leading-[1.5] text-muted-foreground">
                Load up 2 points since Monday. Same week last month: steady at 3.
              </p>
            </div>
          </LeadSection>

          <LeadSection
            label="1:1 brief"
            description="Drawn from his last four check-ins."
          >
            <div className="px-5 py-4">
              <ul className="space-y-3">
                {[
                  "“Two pickers short” appeared three mornings running.",
                  "Load rose on the days he covered the late inbound.",
                  "He has not taken a break before 13:00 since Monday.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Quote className="mt-0.5 h-3 w-3 flex-shrink-0 text-[var(--ld-muted)]" />
                    <p className="text-[12.5px] leading-[1.5] text-[var(--ld-text)]">{line}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-3 rounded-xl border border-[var(--ld-border)] px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
                  Suggested opening
                </p>
                <p className="mt-0.5 text-[12px] leading-[1.5] text-[var(--ld-text)]">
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
                >
                  Book a 1:1
                  <ArrowRight className="h-3.5 w-3.5" />
                </DemoControl>
              </div>
            </div>
          </LeadSection>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PerformHero
        description="Who needs you this week, what each person is carrying, and where the reviews stand."
        stats={[
          { label: "Directs", value: "14" },
          { label: "Checked in", value: "11" },
        ]}
        tiles={[
          { label: "Needs attention", value: "3", hint: "2 conversations" },
          { label: "Reviews due", value: "4", hint: "H2 cycle" },
          { label: "Participation", value: "79%", hint: "This week" },
          { label: "Coaching logged", value: "6", hint: "Last 30 days" },
        ]}
      />

      <ScopeSwitcher scopes={SCOPES} value="team" onChange={() => {}} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <LeadSection
          label="Needs attention"
          description="Ordered by what needs you, not by name."
        >
          <div>
            {ATTENTION.map((item) => {
              const Icon = item.icon;
              const row = (
                <div className="flex w-full items-center gap-3 border-b border-[var(--ld-border)] px-5 py-3.5 text-left last:border-0">
                  <div
                    className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${item.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-[var(--ld-text)]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--ld-muted)]">{item.meta}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-[var(--ld-muted)]" />
                </div>
              );

              return item.action ? (
                <DemoControl
                  key={item.id}
                  id={item.action}
                  activeAction={activeAction}
                  onAction={onAction}
                  onInert={onInert}
                  className="block w-full hover:bg-[var(--ld-panel)]"
                >
                  {row}
                </DemoControl>
              ) : (
                <div key={item.id}>{row}</div>
              );
            })}
          </div>
        </LeadSection>

        <div className="space-y-6">
          <LeadSection label="Team check-ins" description="How much of your team is checking in.">
            <div className="px-5 py-4">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 flex-shrink-0 text-[var(--ld-muted)]" />
                <p className="flex-1 text-sm font-semibold text-[var(--ld-text)]">This week</p>
                <span className="text-xs font-semibold tabular-nums text-[var(--ld-muted)]">
                  11 of 14
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--ld-panel)]">
                <div className="h-full rounded-full bg-[var(--ld-accent)]" style={{ width: "79%" }} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ld-muted)]">
                79% of your team has checked in this week. 3 still to check in.
              </p>
              <p className="mt-1 truncate text-[11px] text-[var(--ld-muted)]">
                Waiting on Sam Whitfield, Tom Okafor, Lena Fischer
              </p>
            </div>
          </LeadSection>

          <LeadSection label="Team outcomes" description="KPIs and goals, and where each stands.">
            <div className="space-y-3 px-5 py-4">
              {OUTCOMES.map((outcome) => (
                <div key={outcome.label}>
                  <div className="mb-1 flex items-center justify-between">
                    <p className="truncate text-xs font-medium text-[var(--ld-text)]">
                      {outcome.label}
                    </p>
                    <span className="text-[10px] tabular-nums text-[var(--ld-muted)]">
                      {outcome.value}%
                    </span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-[var(--ld-panel)]">
                    <div
                      className="h-full rounded-full bg-[#0202ff]"
                      style={{ width: `${outcome.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </LeadSection>
        </div>
      </div>
    </div>
  );
}
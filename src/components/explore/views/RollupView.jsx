import React from "react";
import { AlertTriangle, Lock, TrendingUp, ArrowUpRight } from "lucide-react";
import { HERO_IMAGES } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

const TEAMS = [
  { name: "Shift A · Marcus Reed", people: 5, participation: 88, trend: "steady", tone: "green" },
  { name: "Shift B · Dana Whitmore", people: 6, participation: 82, trend: "down 2 weeks", tone: "amber" },
  { name: "Client care · Priya Shah", people: 4, participation: 100, trend: "up", tone: "green" },
  { name: "Dock nights · Ana Ortiz", people: 7, participation: 71, trend: "down", tone: "amber" },
];

const REACHES = [
  "Participation by team, this week and last",
  "Where a wellbeing trend has moved for two weeks",
  "Which reviews are waiting on a manager",
  "Milestones earned across the operation",
];

const STAYS = [
  "Individual check-in notes",
  "Atreus conversations",
  "The content of a supervisor's 1:1",
];

export default function RollupView({ role }) {
  const isDirector = role.id === "director";
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.perform}
        eyebrow="Operations · week to 20 November"
        headline={isDirector ? "What reaches you, and what does not" : "One rhythm across both sites"}
        sub={
          isDirector
            ? "Yhan reads the operation rolled up. The detail that belongs to a supervisor stays with the supervisor."
            : "The same check-in, the same questions, the same review calendar, read at the level each leader acts on."
        }
        pill="Rolled-up view"
        pillIcon={TrendingUp}
        tiles={[
          { label: "Participation", value: "82%", hint: "of people checked in" },
          { label: "Goals on track", value: "68%", hint: "this quarter" },
          { label: "Reviews waiting", value: "7", hint: "on managers" },
          { label: "At risk", value: "3", hint: "teams to look at" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <LeadSection
            label="By team"
            description="Participation is the number that tells you whether the operating rhythm is real."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {TEAMS.map((t) => (
                <div key={t.name} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-bold" style={{ color: "var(--ld-text)" }}>
                        {t.name}
                      </p>
                      <p className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                        {t.people} people · trend {t.trend}
                      </p>
                    </div>
                    <span
                      className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        t.tone === "green"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-amber-200 bg-amber-50 text-amber-700"
                      }`}
                    >
                      {t.participation}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--ld-panel)" }}>
                    <div
                      className={`h-1.5 rounded-full ${t.tone === "green" ? "bg-emerald-500" : "bg-amber-500"}`}
                      style={{ width: `${t.participation}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </LeadSection>

          <LeadSection label="Needs attention" description="Where a conversation is overdue." collapsible>
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {[
                { title: "Shift B: load has risen for two weeks", meta: "4 of 6 people · wellbeing trend" },
                { title: "Dock nights: participation fell 11 points", meta: "Ana Ortiz · check-ins" },
                { title: "7 reviews are waiting on managers", meta: "March cycle · preparation" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-2.5 px-5 py-3">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold leading-snug" style={{ color: "var(--ld-text)" }}>
                      {item.title}
                    </p>
                    <p className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                      {item.meta}
                    </p>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "var(--ld-muted)" }} />
                </div>
              ))}
            </div>
          </LeadSection>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              What reaches this page
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {REACHES.map((line) => (
                <li key={line} className="flex items-start gap-1.5 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-emerald-500" />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border p-5" style={{ borderColor: "var(--ld-border)", background: "var(--ld-panel)" }}>
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "var(--ld-muted)" }} />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
                What never reaches this page
              </p>
            </div>
            <ul className="mt-2.5 space-y-1.5">
              {STAYS.map((line) => (
                <li key={line} className="flex items-start gap-1.5 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-[var(--ld-border)]" />
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              This is the line that keeps the check-in honest. Remove it and participation
              drops, whatever the policy says.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
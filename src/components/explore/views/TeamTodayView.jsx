import React from "react";
import { AlertTriangle, ArrowUpRight, Target, Users } from "lucide-react";
import { HERO_IMAGES, SHIFT_ROSTER } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

const ATTENTION = [
  {
    title: "Dev Patel has not checked in today",
    meta: "Shift A · 3 hours into the shift",
    tone: "amber",
  },
  {
    title: "Priya Shah's load has risen two weeks running",
    meta: "Shift A · wellbeing trend",
    tone: "amber",
  },
  {
    title: "Marcus Reed's review of the shift is due Friday",
    meta: "Reviews · waiting on you",
    tone: "blue",
  },
];

const OWN_MEASURES = [
  { label: "Customer interactions", value: "15", hint: "this week" },
  { label: "Escalations closed", value: "4", hint: "this week" },
  { label: "1:1s held", value: "3 / 5", hint: "this month" },
];

function StatusPill({ tone, children }) {
  const cls =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : "bg-amber-50 text-amber-700 border-amber-200";
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cls}`}>
      {children}
    </span>
  );
}

export default function TeamTodayView({ role }) {
  const checkedIn = SHIFT_ROSTER.filter((p) => p.status === "Checked in").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.perform}
        eyebrow="Friday, 20 November"
        headline="Performance in focus"
        sub={`${role.person.split(" ")[0]}'s view: daily activity across the people who report to them, and the same measures applied to the leader.`}
        pill="Your Performance Space"
        pillIcon={Target}
        tiles={[
          { label: "Check-ins", value: `${checkedIn} / ${SHIFT_ROSTER.length}`, hint: "today" },
          { label: "Open reviews", value: "2", hint: "waiting on you" },
          { label: "Milestones", value: "2", hint: "earned this quarter" },
          { label: "At risk", value: "1", hint: "person with a gap" },
        ]}
      />

      <div className="mb-5 inline-flex items-center gap-1 rounded-full border p-1" style={{ borderColor: "var(--ld-border)", background: "var(--ld-surface)" }}>
        {["My work", "My team", "Check-ins"].map((label) => (
          <span
            key={label}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              label === "My team" ? "bg-[#0202ff] text-white shadow-sm" : ""
            }`}
            style={label === "My team" ? undefined : { color: "var(--ld-muted)" }}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <LeadSection
            label="Needs attention"
            description="The reviews and conversations your team is waiting on."
            collapsible
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {ATTENTION.map((item) => (
                <div key={item.title} className="flex items-start gap-2.5 px-5 py-3">
                  <AlertTriangle
                    className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${
                      item.tone === "amber" ? "text-amber-500" : "text-[#0202ff]"
                    }`}
                  />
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

          <LeadSection
            label="Your own measures"
            description="A leader is on the same record as the team. Customer interactions count here too."
          >
            <div className="grid grid-cols-3 gap-2 px-5 py-4">
              {OWN_MEASURES.map((m) => (
                <div key={m.label} className="rounded-xl px-3 py-2.5" style={{ background: "var(--ld-panel)" }}>
                  <p className="text-[9px] font-medium uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                    {m.label}
                  </p>
                  <p className="mt-1 text-lg font-extrabold leading-none" style={{ color: "var(--ld-text)" }}>
                    {m.value}
                  </p>
                  <p className="mt-1 text-[9px]" style={{ color: "var(--ld-muted)" }}>
                    {m.hint}
                  </p>
                </div>
              ))}
            </div>
          </LeadSection>
        </div>

        <div className="space-y-4">
          <LeadSection
            label="Team check-ins"
            description="Who checked in today, and the badges they have earned."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {SHIFT_ROSTER.map((p) => (
                <div key={p.name} className="flex items-center gap-3 px-5 py-3">
                  <div
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: "var(--ld-panel)", color: "var(--ld-muted)" }}
                  >
                    {p.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[12px] font-bold" style={{ color: "var(--ld-text)" }}>
                        {p.name}
                      </p>
                      {p.badges.map((b) => (
                        <span
                          key={b}
                          className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                          style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                      {p.role}
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <StatusPill tone={p.tone}>{p.status}</StatusPill>
                    <span className="text-[9px]" style={{ color: "var(--ld-muted)" }}>
                      {p.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </LeadSection>

          <div className="ld-card p-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 flex-shrink-0" style={{ color: "var(--ld-muted)" }} />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
                What stays below you
              </p>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Private notes, and anything a person chose to write for themselves, do not appear
              on this page. A leader reads the trend and the numbers, not the diary.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
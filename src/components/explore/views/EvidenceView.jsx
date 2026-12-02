import React from "react";
import { CalendarDays, MessageSquareQuote, Sparkles } from "lucide-react";
import { HERO_IMAGES, EVIDENCE } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

const MAX_LOADS = Math.max(...EVIDENCE.months.map((m) => m.loads));

export default function EvidenceView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.perform}
        eyebrow="Ebony Carter · since joining"
        headline="A year of evidence, not one week"
        sub="The record is built from dated entries, so March is a conversation about what happened, not about what someone remembers."
        pill="Performance record"
        pillIcon={CalendarDays}
        stats={[
          { label: "Check-ins", value: "216" },
          { label: "Loads", value: "312" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <LeadSection
            label="The year"
            description="Loads completed each month, from the check-ins the person logged."
          >
            <div className="px-5 pb-5 pt-4">
              <div className="flex h-28 items-end gap-1.5">
                {EVIDENCE.months.map((m) => (
                  <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t bg-[#0202ff]/85"
                      style={{ height: `${Math.max(6, (m.loads / MAX_LOADS) * 100)}%` }}
                      title={`${m.month}: ${m.loads} loads`}
                    />
                    <span className="text-[9px] font-medium" style={{ color: "var(--ld-muted)" }}>
                      {m.month}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                Eleven months of steady output. A bad fortnight in July is visible, and so is
                the recovery. Neither one defines the year.
              </p>
            </div>
          </LeadSection>

          <LeadSection
            label="What the record holds"
            description="Quantitative entries and a supervisor's observations, side by side."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {EVIDENCE.observations.map((entry) => (
                <div key={entry.date} className="flex items-start gap-3 px-5 py-3.5">
                  <div
                    className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg"
                    style={{ background: "var(--ld-panel)" }}
                  >
                    {entry.kind === "Milestone" ? (
                      <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--ld-accent)" }} />
                    ) : (
                      <MessageSquareQuote className="h-3.5 w-3.5" style={{ color: "var(--ld-muted)" }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                        {entry.kind}
                      </p>
                      <span className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                        {entry.date} · {entry.by}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed" style={{ color: "var(--ld-text)" }}>
                      {entry.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </LeadSection>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <LeadSection label="What the March review opens with">
            <div className="grid grid-cols-2 gap-2 px-5 py-4">
              {EVIDENCE.review.map((row) => (
                <div key={row.label} className="rounded-xl px-3 py-2.5" style={{ background: "var(--ld-panel)" }}>
                  <p className="text-[9px] font-medium uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                    {row.label}
                  </p>
                  <p className="mt-1 text-lg font-extrabold leading-none" style={{ color: "var(--ld-text)" }}>
                    {row.value}
                  </p>
                </div>
              ))}
            </div>
          </LeadSection>

          <div className="rounded-2xl border p-5" style={{ borderColor: "#f3d9b5", background: "#fffaf2" }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
              Recency bias, in one line
            </p>
            <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
              A manager who dislikes the last conversation they had is still looking at eleven
              months of output and nine dated observations. The decision has somewhere to land
              other than a feeling.
            </p>
          </div>

          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              Who can read this
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Ebony, her supervisor, and the review she is part of. The director reads the
              operation, not this page. The record belongs to the person it describes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
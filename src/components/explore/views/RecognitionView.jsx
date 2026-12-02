import React from "react";
import { Award, Check, Sparkles, Trophy } from "lucide-react";
import { HERO_IMAGES, MILESTONES, STREAK_BADGE } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

export default function RecognitionView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.develop}
        eyebrow="Recognition · Ebony Carter"
        headline="Fifty loads is a milestone, not a ranking"
        sub="Recognition is personal and role-appropriate, so it still means something when the next dock, or the next client, is counted differently."
        pill="Milestones & badges"
        pillIcon={Trophy}
        stats={[{ label: "Milestones", value: "2" }]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <LeadSection
            label="Ebony's milestones"
            description="Reached by doing the work, not by beating the person beside her."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {MILESTONES.map((m) => (
                <div key={m.label} className="flex items-center gap-3 px-5 py-3.5">
                  <div
                    className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                      m.earned ? "bg-[#0202ff]" : ""
                    }`}
                    style={m.earned ? undefined : { background: "var(--ld-panel)" }}
                  >
                    {m.earned ? (
                      <Check className="h-4 w-4 text-white" />
                    ) : (
                      <Award className="h-4 w-4" style={{ color: "var(--ld-muted)" }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[12px] font-bold" style={{ color: "var(--ld-text)" }}>
                        {m.label}
                      </p>
                      {m.highlight && (
                        <span className="rounded-full bg-[#0202ff]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0202ff]">
                          Just earned
                        </span>
                      )}
                    </div>
                    <p className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                      {m.note}
                    </p>
                  </div>
                  {!m.earned && (
                    <span className="flex-shrink-0 text-[10px] font-medium" style={{ color: "var(--ld-muted)" }}>
                      In progress
                    </span>
                  )}
                </div>
              ))}
            </div>
          </LeadSection>

          <LeadSection label="Where it shows up" description="A badge nobody sees is not recognition.">
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--ld-border)" }}>
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                  >
                    EC
                  </div>
                  <div>
                    <p className="text-[12px] font-bold" style={{ color: "var(--ld-text)" }}>
                      Ebony Carter
                    </p>
                    <p className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                      Logistics Associate
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span
                    className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                    style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                  >
                    {MILESTONES[1].label}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                    style={{ background: "var(--ld-panel)", color: "var(--ld-muted)" }}
                  >
                    {STREAK_BADGE.label}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--ld-border)" }}>
                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                  On the supervisor's team card
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[9px] font-bold"
                    style={{ background: "var(--ld-panel)", color: "var(--ld-muted)" }}
                  >
                    EC
                  </div>
                  <p className="text-[11px] font-bold" style={{ color: "var(--ld-text)" }}>
                    Ebony Carter
                  </p>
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                    style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                  >
                    50 loads
                  </span>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                  Visible beside her name, without opening her record.
                </p>
              </div>
            </div>
          </LeadSection>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="ld-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: "var(--ld-accent)" }} />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
                Why not one leaderboard
              </p>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              A care associate who handles 40 calls and a dock associate who moves 50 loads are
              not on the same scale. A single ranking makes one of them look worse for doing a
              different job.
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Leaderboards exist in the product, and they are useful inside a genuinely
              comparable group. They are not the default, and they are not what this programme
              is built on.
            </p>
          </div>

          <div className="rounded-2xl border p-5" style={{ borderColor: "#f3d9b5", background: "#fffaf2" }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
              Illustrative only
            </p>
            <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
              The thresholds shown here (10, 50 and a 100-load annual milestone) and the idea of
              a non-monetary reward are a proposal from the call, not an agreed programme. They
              are marked illustrative in this demo on purpose.
            </p>
          </div>

          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              What the recognition is for
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Sustained activity, not a lucky week. The milestone is tied to the same check-in
              data the review reads, so recognition and performance tell one story.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
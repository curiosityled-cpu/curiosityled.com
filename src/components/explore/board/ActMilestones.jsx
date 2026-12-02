/**
 * Act 5 — Recognition that fits the role.
 *
 * Milestones per person and per role, using the app's badge language. The
 * leaderboard is named only to say it is a choice, not the model.
 */
import React from "react";
import { Award, Medal, Check, Trophy, Users } from "lucide-react";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import { ACTS, HEROES, MILESTONES } from "@/lib/exploreBoardDemo";

const TONE = {
  violet: "bg-violet-50 text-violet-600",
  emerald: "bg-emerald-50 text-emerald-600",
  blue: "bg-blue-50 text-blue-600",
  amber: "bg-amber-50 text-amber-600",
};

export default function ActMilestones() {
  const act = ACTS[4];

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.milestones}
        tiles={[
          { label: "Thresholds reached", value: "2", hint: "of 3 this year" },
          { label: "Annual progress", value: "78/100", hint: "loads" },
          { label: "Badges earned", value: "4", hint: "on the profile" },
          { label: "Leaderboards running", value: "0", hint: "off by default" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LeadSection
          label="Milestones · Marcus Bell"
          description="Set against his own annual measure, not against the person beside him."
        >
          <div className="px-5 py-4">
            <div className="space-y-2">
              {MILESTONES.ladder.map((step) => {
                const earned = step.status === "earned";
                return (
                  <div
                    key={step.threshold}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      earned
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-[var(--ld-border)] bg-[var(--ld-panel)]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                        earned ? "bg-emerald-600 text-white" : "bg-white text-[var(--ld-muted)] ring-1 ring-[var(--ld-border)]"
                      }`}
                    >
                      {earned ? <Check className="h-3.5 w-3.5" /> : <Trophy className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-[var(--ld-text)]">{step.threshold}</p>
                      <p className="text-[10.5px] text-[var(--ld-muted)]">
                        {earned ? `Reached ${step.when}` : `${step.when} · in progress`}
                      </p>
                    </div>
                    {!earned && (
                      <div className="w-24 flex-shrink-0">
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--ld-border)]">
                          <div className="h-full rounded-full bg-[#0202ff]" style={{ width: "78%" }} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
              The threshold is proposed by Go Flat Bridge. The platform records the activity and
              recognises the moment — the reward itself stays the customer's decision.
            </p>
          </div>
        </LeadSection>

        <LeadSection
          label="On the profile"
          description="The same badges the manager sees beside the person on the team read."
        >
          <ul className="divide-y divide-[var(--ld-border)]">
            {MILESTONES.badges.map((badge) => (
              <li key={badge.name} className="flex items-center gap-3 px-5 py-3">
                <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${TONE[badge.tone]}`}>
                  <Medal className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[var(--ld-text)]">{badge.name}</p>
                  <p className="text-[10.5px] text-[var(--ld-muted)]">{badge.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-start gap-2 border-t border-[var(--ld-border)] px-5 py-3">
            <Award className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--ld-accent)]" />
            <p className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
              Recognition is non-monetary by default: a badge on the profile, a line on the shift
              board, a pin if the customer wants one.
            </p>
          </div>
        </LeadSection>
      </div>

      <div className="mt-4">
        <LeadSection
          label="Per role, not per ranking"
          description="Two jobs, two measures. This is what stops the floor competing on a number that only fits one of them."
        >
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
            {MILESTONES.roleExamples.map((ex) => (
              <div key={ex.role} className="rounded-xl border border-[var(--ld-border)] px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-[var(--ld-muted)]" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
                    {ex.role}
                  </p>
                </div>
                <p className="mt-1.5 text-[12.5px] font-semibold text-[var(--ld-text)]">
                  {ex.person} · {ex.measure}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--ld-border)]">
                    <div className="h-full rounded-full bg-[#0202ff]" style={{ width: `${ex.pct}%` }} />
                  </div>
                  <span className="text-[10.5px] font-semibold tabular-nums text-[var(--ld-text)]">
                    {ex.progress}
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-[1.45] text-[var(--ld-muted)]">{ex.note}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--ld-border)] px-5 py-3">
            <ul className="space-y-1.5">
              {MILESTONES.principles.map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-[var(--ld-muted)]" />
                  <span className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </LeadSection>
      </div>

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
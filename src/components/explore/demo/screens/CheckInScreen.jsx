import React from "react";
import { ArrowRight, CheckCircle2, Sun } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";
import { CHECK_IN_PRESETS, SCALE_LABELS } from "@/lib/checkInPresets";

const MEASURES = CHECK_IN_PRESETS.balance.measures;
const SCORES = { energy: 3, confidence: 3, focus: 3, load: 4, growth: 3 };
const CURRENT = MEASURES[3]; // Load · Pressure
const ROLE = "Priya Whitfield · Operations manager · 14 direct reports";

const TEAM_QUESTION = "Did you protect the time you planned for your team today?";
const TEAM_ANSWERS = ["All of it", "Part of it", "Not today"];

export default function CheckInScreen({ step, activeAction, onAction, onInert }) {
  const done = step?.variant === "done";

  if (done) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="ld-card overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3.5">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">Morning check-in done</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{ROLE}</p>
              <div className="mt-1 flex flex-wrap gap-3">
                {MEASURES.map((measure) => (
                  <div key={measure.key} className="flex items-center gap-1">
                    <span className="text-xs">{measure.emoji}</span>
                    <span className="text-xs font-semibold text-foreground">
                      {SCORES[measure.key]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <span className="flex-shrink-0 text-xs font-medium text-[#0202ff]">Edit</span>
          </div>
        </div>

        <LeadCard padded={false} className="overflow-hidden">
          <div className="border-b border-[var(--ld-border)] px-5 pb-3 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-text)]">
              What your manager sees
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
              Today's summary, attached to the shift. Your notes stay with you.
            </p>
          </div>
          <div className="px-5 py-4">
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2">
              <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
              <p className="text-[11.5px] leading-[1.5] text-amber-800">
                Load 4/5 · flagged “review cycle and two 1:1s slipped”. One conversation suggested.
              </p>
            </div>
            <p className="mt-2 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
              Your team: 11 of 14 checked in this week. Sam Whitfield, Tom Okafor and Lena Fischer
              have not — visible to you, aggregated above you.
            </p>
            <div className="mt-3 flex justify-end">
              <DemoControl
                id="see-perform"
                activeAction={activeAction}
                onAction={onAction}
                onInert={onInert}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
              >
                See it in Perform
                <ArrowRight className="h-3.5 w-3.5" />
              </DemoControl>
            </div>
          </div>
        </LeadCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="ld-card overflow-hidden">
        <div className="border-b border-[var(--ld-border)] px-5 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-amber-400" />
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Morning check-in
            </p>
            <span className="ml-auto text-xs text-muted-foreground">
              {MEASURES.indexOf(CURRENT) + 1}/{MEASURES.length}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{ROLE}</p>
        </div>

        <div className="h-1 bg-muted">
          <div
            className="h-1 bg-[#0202ff]"
            style={{ width: `${((MEASURES.indexOf(CURRENT) + 1) / MEASURES.length) * 100}%` }}
          />
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="flex items-center gap-2">
            <span className="text-xl">{CURRENT.emoji}</span>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0202ff]">
              {CURRENT.label} · {CURRENT.desc}
            </p>
          </div>

          <p className="text-sm font-medium leading-snug text-foreground">
            My load today is manageable.
          </p>

          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={`flex-1 rounded-xl py-2.5 text-center text-sm font-semibold ${
                  n === SCORES.load
                    ? "bg-[#0202ff] text-white shadow-sm"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {n}
                <span className="mt-0.5 block text-[9px] font-normal leading-tight opacity-80">
                  {SCALE_LABELS[n]}
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">+ Add a note</p>

          <div className="rounded-xl border border-[var(--ld-border)] px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
              Your KPI · custom question
            </p>
            <p className="mt-1 text-[12.5px] font-medium leading-snug text-foreground">
              {TEAM_QUESTION}
            </p>
            <div className="mt-2 flex gap-1.5">
              {TEAM_ANSWERS.map((option, i) => (
                <span
                  key={option}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-center text-[10.5px] font-semibold ${
                    i === 1 ? "bg-[#0202ff] text-white" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {option}
                </span>
              ))}
            </div>
          </div>

          <DemoControl
            id="submit-checkin"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#0101dd]"
          >
            Complete check-in
            <ArrowRight className="h-3.5 w-3.5" />
          </DemoControl>

          <p className="text-center text-xs text-muted-foreground">
            Complete a missed check-in
          </p>
        </div>
      </div>

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Visible to you and your manager. Site roll-ups are aggregated, never individual.
      </p>
    </div>
  );
}
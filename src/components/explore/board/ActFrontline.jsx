/**
 * Act 2 — A day at the frontline.
 *
 * Mirrors the morning check-in: the same five-point score pickers, the tenant's
 * own operational questions, and the attendance row that will come from
 * Homebase. Submitting shows what the record now holds.
 */
import React, { useState } from "react";
import { Check, CheckCircle2, Clock3, Minus, Plus, ArrowRight, ClipboardList, Database, UserRound } from "lucide-react";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import SourceChip from "@/components/explore/board/SourceChip";
import { ACTS, FRONTLINE, HEROES } from "@/lib/exploreBoardDemo";

const SCALE_LABELS = ["", "Low", "Fair", "Steady", "Good", "High"];

function ScorePicker({ value, onChange }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-all ${
            value === n ? "bg-[#0202ff] text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/70"
          }`}
        >
          {n}
          <span className="mt-0.5 block text-[8px] font-normal leading-tight opacity-80">
            {SCALE_LABELS[n]}
          </span>
        </button>
      ))}
    </div>
  );
}

function NumberField({ item, value, onChange }) {
  const over = item.target != null && Number(value) >= item.target;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ld-border)] px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium leading-snug text-[var(--ld-text)]">{item.question}</p>
        <p className="mt-0.5 text-[10.5px] text-[var(--ld-muted)]">
          {item.note}
          {item.target != null && ` · target ${item.target}`}
        </p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-1">
        <button
          onClick={() => onChange(Math.max(0, Number(value) - 1))}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--ld-border)] text-[var(--ld-muted)] hover:bg-muted"
          aria-label="Decrease"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className={`w-10 text-center text-sm font-bold tabular-nums ${over ? "text-emerald-600" : "text-[var(--ld-text)]"}`}>
          {value}
        </span>
        <button
          onClick={() => onChange(Number(value) + 1)}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--ld-border)] text-[var(--ld-muted)] hover:bg-muted"
          aria-label="Increase"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export default function ActFrontline({ onNext }) {
  const act = ACTS[1];
  const [scores, setScores] = useState(() =>
    Object.fromEntries(FRONTLINE.measures.map((m) => [m.key, m.start]))
  );
  const [loads, setLoads] = useState(FRONTLINE.kpis[0].value);
  const [interactions, setInteractions] = useState(FRONTLINE.kpis[1].value);
  const [submitted, setSubmitted] = useState(false);

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.frontline}
        tiles={[
          { label: "Time to complete", value: "40s", hint: "in the app, Teams or email" },
          { label: "Wellbeing", value: "3", hint: "measures" },
          { label: "Operational", value: "2", hint: "of Go Flat Bridge's questions" },
          { label: "Attendance", value: "1", hint: "check — planned" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LeadSection
          label={`Morning check-in · ${FRONTLINE.date}`}
          description={`${FRONTLINE.person} · ${FRONTLINE.role}`}
        >
          <div className="space-y-4 px-5 py-4">
            {FRONTLINE.measures.map((m) => (
              <div key={m.key}>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <p className="text-[12px] font-semibold text-[var(--ld-text)]">{m.label}</p>
                  <p className="text-[10px] text-[var(--ld-muted)]">
                    {m.low} → {m.high}
                  </p>
                </div>
                <ScorePicker
                  value={scores[m.key]}
                  onChange={(v) => {
                    setScores((prev) => ({ ...prev, [m.key]: v }));
                    setSubmitted(false);
                  }}
                />
              </div>
            ))}

            <div className="border-t border-[var(--ld-border)] pt-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
                Operational questions
              </p>
              <div className="space-y-2">
                <NumberField
                  item={FRONTLINE.kpis[0]}
                  value={loads}
                  onChange={(v) => {
                    setLoads(v);
                    setSubmitted(false);
                  }}
                />
                <NumberField
                  item={FRONTLINE.kpis[1]}
                  value={interactions}
                  onChange={(v) => {
                    setInteractions(v);
                    setSubmitted(false);
                  }}
                />
                <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--ld-border)] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium leading-snug text-[var(--ld-text)]">
                      {FRONTLINE.kpis[2].question}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-[var(--ld-muted)]">
                      {FRONTLINE.kpis[2].note}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    No
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--ld-panel)] px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <Clock3 className="h-3.5 w-3.5 flex-shrink-0 text-[var(--ld-muted)]" />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-[var(--ld-text)]">
                    Attendance · {FRONTLINE.attendance.detail}
                  </p>
                  <p className="text-[10px] text-[var(--ld-muted)]">From {FRONTLINE.attendance.source}</p>
                </div>
              </div>
              <SourceChip status={FRONTLINE.attendance.status} />
            </div>

            <button
              onClick={() => setSubmitted(true)}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                submitted ? "bg-emerald-600 text-white" : "bg-[#0202ff] text-white hover:bg-[#0101dd]"
              }`}
            >
              {submitted ? <CheckCircle2 className="h-4 w-4" /> : null}
              {submitted ? "Check-in recorded" : "Submit check-in"}
            </button>
          </div>
        </LeadSection>

        <div className="space-y-4">
          <LeadSection
            label="What the record now holds"
            description="One submission, three kinds of evidence — all timestamped to the shift."
          >
            <div className="px-5 py-4">
              {submitted ? (
                <ul className="space-y-2">
                  {FRONTLINE.recorded.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100">
                        <Check className="h-2.5 w-2.5 text-emerald-700" />
                      </span>
                      <span className="text-[12.5px] leading-[1.5] text-[var(--ld-text)]">{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] leading-[1.55] text-[var(--ld-muted)]">
                  Submit the check-in to see exactly what lands on the record — and what each level
                  above will read from it.
                </p>
              )}
            </div>
            {submitted && (
              <button
                onClick={onNext}
                className="flex w-full items-center justify-between gap-2 border-t border-[var(--ld-border)] px-5 py-3 text-left transition-colors hover:bg-[var(--ld-panel)]"
              >
                <span className="text-[12px] font-semibold text-[#0202ff]">
                  See what Ebony and Andre read
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#0202ff]" />
              </button>
            )}
          </LeadSection>

          <LeadSection label="What this replaces" description="The three things a floor usually runs on.">
            <div className="divide-y divide-[var(--ld-border)]">
              {[
                { icon: ClipboardList, title: "The spreadsheet", body: "KPI questions copied from a sheet and chased at the end of the week." },
                { icon: Database, title: "Separate systems", body: "Attendance in Homebase, performance in a review file, wellbeing nowhere." },
                { icon: UserRound, title: "The manager's memory", body: "Whatever the supervisor happens to remember in March." },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="flex items-start gap-3 px-5 py-3">
                  <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--ld-muted)]" />
                  <div>
                    <p className="text-[12.5px] font-semibold text-[var(--ld-text)]">{title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </LeadSection>
        </div>
      </div>

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
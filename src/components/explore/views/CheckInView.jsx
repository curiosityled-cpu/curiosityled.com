import React, { useMemo, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Minus, Plus, Sun, Eye, Lock } from "lucide-react";
import {
  HERO_IMAGES,
  KPI_QUESTIONS,
  WELLBEING_MEASURES,
  WEEK,
} from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

function WeekStrip() {
  return (
    <div className="flex items-end gap-1.5">
      {WEEK.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
              d.today
                ? "border-2 border-[#0202ff] text-[#0202ff]"
                : d.done
                ? "bg-[#0202ff] text-white"
                : "bg-[var(--ld-panel)] text-[var(--ld-muted)]"
            }`}
          >
            {d.done ? "✓" : d.day}
          </div>
          <span className="text-[9px] font-medium" style={{ color: "var(--ld-muted)" }}>
            {d.day}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function CheckInView() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [answers, setAnswers] = useState({
    loads: KPI_QUESTIONS[0].start,
    calls: KPI_QUESTIONS[1].start,
    escalations: KPI_QUESTIONS[2].start,
    ontime: 0,
  });
  const [wellbeing, setWellbeing] = useState(
    Object.fromEntries(WELLBEING_MEASURES.map((m) => [m.key, m.value]))
  );

  const total = KPI_QUESTIONS.length + 1; // KPI questions + one wellbeing step
  const onWellbeing = step === KPI_QUESTIONS.length;
  const current = KPI_QUESTIONS[step];

  const summary = useMemo(
    () => [
      { label: "Loads", value: answers.loads },
      { label: "Calls", value: answers.calls },
      { label: "Escalations", value: answers.escalations },
    ],
    [answers]
  );

  const next = () => {
    if (step < total - 1) setStep(step + 1);
    else setDone(true);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.lead}
        eyebrow="Friday, 20 November"
        headline="Good morning, Ebony."
        sub="Your shift starts in twelve minutes. Two minutes here is the whole ask."
        pill="Your Lead page"
        pillIcon={Sun}
        stats={[
          { label: "Streak", value: "4 days" },
          { label: "Week", value: "4 / 5" },
        ]}
      >
        <div className="mt-4">
          <WeekStrip />
        </div>
      </DemoHeroBand>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="space-y-4">
          {done ? (
            <div className="ld-card overflow-hidden">
              <div className="flex items-center gap-2 border-b px-5 pb-3 pt-4" style={{ borderColor: "var(--ld-border)" }}>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--ld-text)" }}>
                  Check-in complete
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="text-sm font-bold" style={{ color: "var(--ld-text)" }}>
                  Logged for Friday, 20 November
                </p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                  It is now part of the record that the March review opens with. Nothing else
                  is written about you today.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {summary.map((s) => (
                    <div key={s.label} className="rounded-xl px-3 py-2" style={{ background: "var(--ld-panel)" }}>
                      <p className="text-[9px] font-medium uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                        {s.label}
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold leading-none" style={{ color: "var(--ld-text)" }}>
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {WELLBEING_MEASURES.map((m) => (
                    <span
                      key={m.key}
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                    >
                      {m.label} {wellbeing[m.key]}/5
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setDone(false);
                    setStep(0);
                  }}
                  className="mt-4 w-full rounded-xl border py-2 text-xs font-semibold"
                  style={{ borderColor: "var(--ld-border)", color: "var(--ld-muted)" }}
                >
                  Run the check-in again
                </button>
              </div>
            </div>
          ) : (
            <div className="ld-card overflow-hidden">
              <div className="flex items-center gap-2 border-b px-5 pb-3 pt-4" style={{ borderColor: "var(--ld-border)" }}>
                <Sun className="h-4 w-4 text-amber-400" />
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--ld-text)" }}>
                  Morning check-in
                </p>
                <span className="ml-auto text-xs" style={{ color: "var(--ld-muted)" }}>
                  {step + 1}/{total}
                </span>
              </div>
              <div className="h-1" style={{ background: "var(--ld-panel)" }}>
                <div
                  className="h-1 bg-[#0202ff] transition-all duration-300"
                  style={{ width: `${((step + 1) / total) * 100}%` }}
                />
              </div>

              {!onWellbeing ? (
                <div className="px-5 py-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#0202ff]">
                    {current.label}
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-snug" style={{ color: "var(--ld-text)" }}>
                    {current.question}
                  </p>

                  {current.options ? (
                    <div className="mt-4 space-y-1.5">
                      {current.options.map((opt, i) => (
                        <button
                          key={opt}
                          onClick={() => setAnswers((a) => ({ ...a, [current.id]: i }))}
                          className={`w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                            answers[current.id] === i
                              ? "bg-[#0202ff] text-white shadow-sm"
                              : "bg-[var(--ld-panel)] text-[var(--ld-text)]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        onClick={() =>
                          setAnswers((a) => ({ ...a, [current.id]: Math.max(0, a[current.id] - 1) }))
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-xl border"
                        style={{ borderColor: "var(--ld-border)", color: "var(--ld-text)" }}
                        aria-label="Decrease"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <div className="flex-1 rounded-xl py-2.5 text-center" style={{ background: "var(--ld-panel)" }}>
                        <p className="text-2xl font-extrabold leading-none" style={{ color: "var(--ld-text)" }}>
                          {answers[current.id]}
                        </p>
                        <p className="mt-1 text-[10px] font-medium" style={{ color: "var(--ld-muted)" }}>
                          {current.unit}
                        </p>
                      </div>
                      <button
                        onClick={() => setAnswers((a) => ({ ...a, [current.id]: a[current.id] + 1 }))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border"
                        style={{ borderColor: "var(--ld-border)", color: "var(--ld-text)" }}
                        aria-label="Increase"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <p className="mt-3 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                    {current.hint}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      onClick={() => setStep(Math.max(0, step - 1))}
                      disabled={step === 0}
                      className="inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-xs font-semibold disabled:opacity-30"
                      style={{ borderColor: "var(--ld-border)", color: "var(--ld-text)" }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Back
                    </button>
                    <button
                      onClick={next}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0202ff] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0101dd]"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-5 py-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#0202ff]">
                    How the day felt
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-snug" style={{ color: "var(--ld-text)" }}>
                    Three quick reads. Only your supervisor sees the trend, never your notes.
                  </p>

                  <div className="mt-4 space-y-4">
                    {WELLBEING_MEASURES.map((m) => (
                      <div key={m.key}>
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold" style={{ color: "var(--ld-text)" }}>
                            {m.label}
                          </p>
                          <span className="text-[10px]" style={{ color: "var(--ld-muted)" }}>
                            {m.low} → {m.high}
                          </span>
                        </div>
                        <div className="mt-1.5 flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              onClick={() => setWellbeing((w) => ({ ...w, [m.key]: n }))}
                              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
                                wellbeing[m.key] === n
                                  ? "bg-[#0202ff] text-white shadow-sm"
                                  : "bg-[var(--ld-panel)] text-[var(--ld-muted)]"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      onClick={() => setStep(step - 1)}
                      className="inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-xs font-semibold"
                      style={{ borderColor: "var(--ld-border)", color: "var(--ld-text)" }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Back
                    </button>
                    <button
                      onClick={next}
                      className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#0202ff] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0101dd]"
                    >
                      Complete check-in
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--ld-border)", background: "var(--ld-panel)" }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              About attendance
            </p>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              The on-time question is self-reported here. Homebase clock-in data is{" "}
              <span className="font-semibold">planned</span>, not connected, so it is not shown
              as live in this demo.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <LeadSection
            label="What your supervisor sees"
            description="Trend and participation, not the content of private notes."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {[
                { icon: Eye, tone: "text-emerald-600", title: "You checked in", body: "Today at 6:12 am, before your shift." },
                { icon: Eye, tone: "text-emerald-600", title: "Your week", body: "4 of 5 days, the same rhythm as last week." },
                { icon: Eye, tone: "text-emerald-600", title: "Wellbeing trend", body: "Steady. Load has been flat for three weeks." },
                { icon: Lock, tone: "", title: "Your private notes", body: "Not shared. Ever." },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.title} className="flex items-start gap-2.5 px-5 py-3">
                    <Icon
                      className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${row.tone}`}
                      style={row.tone ? undefined : { color: "var(--ld-muted)" }}
                    />
                    <div>
                      <p className="text-[11px] font-bold" style={{ color: "var(--ld-text)" }}>
                        {row.title}
                      </p>
                      <p className="text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                        {row.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </LeadSection>

          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              Why a minute matters
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              One check-in is a feeling. Forty of them are a pattern a supervisor can act on in
              October instead of discovering in March.
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              The questions themselves are configured per organization. Yhan's current set is
              four; the first may be reduced to three once the pilot settles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
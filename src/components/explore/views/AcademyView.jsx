import React, { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ACADEMY, HERO_IMAGES } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

const STAGES = [
  { label: "Lesson", icon: BookOpen },
  { label: "Knowledge check", icon: ClipboardCheck },
  { label: "Practice", icon: MessageSquare },
  { label: "Sign-off", icon: ShieldCheck },
];

function StageRail({ stage, onJump }) {
  return (
    <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
      {STAGES.map((s, i) => {
        const Icon = s.icon;
        const active = i === stage;
        const done = i < stage;
        return (
          <button
            key={s.label}
            onClick={() => onJump(i)}
            className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              active ? "border-[#0202ff] bg-[#0202ff] text-white shadow-sm" : ""
            }`}
            style={active ? undefined : { borderColor: "var(--ld-border)", color: done ? "var(--ld-text)" : "var(--ld-muted)" }}
          >
            {done ? <CheckCircle2 className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

export default function AcademyView() {
  const [stage, setStage] = useState(0);
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState(1);
  const [signed, setSigned] = useState(false);

  const checkDone = ACADEMY.check.every((q) => answers[q.id] != null);
  const turns = ACADEMY.practice.turns;
  const practiceDone = revealed >= turns.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.develop}
        eyebrow={`${ACADEMY.name} · ${ACADEMY.journey}`}
        headline="Ready to grow, Ebony?"
        sub={`Assigned by ${ACADEMY.assignedBy}. A short lesson, a check, then the conversation you will actually have on the dock.`}
        pill="Your Development Space"
        pillIcon={GraduationCap}
        stats={[{ label: "Week", value: "1 / 2" }]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <StageRail stage={stage} onJump={setStage} />

          {stage === 0 && (
            <LeadSection label={ACADEMY.lesson.title} description={`${ACADEMY.lesson.minutes} minute read · no certificate for its own sake`}>
              <div className="px-5 py-4">
                <div className="space-y-2.5">
                  {ACADEMY.lesson.body.map((p) => (
                    <p key={p} className="text-[12px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                      {p}
                    </p>
                  ))}
                </div>
                <button
                  onClick={() => setStage(1)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0202ff] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0101dd]"
                >
                  Mark as watched
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </LeadSection>
          )}

          {stage === 1 && (
            <LeadSection label="Knowledge check" description="Two questions. They tell us what to cover in your first week.">
              <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
                {ACADEMY.check.map((q, qi) => {
                  const picked = answers[q.id];
                  const answered = picked != null;
                  const correct = picked === q.correct;
                  return (
                    <div key={q.id} className="px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                        Question {qi + 1}
                      </p>
                      <p className="mt-1 text-[12px] font-semibold leading-snug" style={{ color: "var(--ld-text)" }}>
                        {q.question}
                      </p>
                      <div className="mt-2.5 space-y-1.5">
                        {q.options.map((opt, oi) => {
                          const selected = picked === oi;
                          return (
                            <button
                              key={opt}
                              onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                              className={`w-full rounded-xl px-3 py-2 text-left text-[11px] font-medium transition-colors ${
                                selected ? "bg-[#0202ff] text-white" : ""
                              }`}
                              style={selected ? undefined : { background: "var(--ld-panel)", color: "var(--ld-text)" }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p
                          className={`mt-2 text-[11px] font-medium ${correct ? "text-emerald-700" : "text-amber-700"}`}
                        >
                          {correct ? q.feedback : "Not quite. " + q.feedback}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="border-t px-5 py-3" style={{ borderColor: "var(--ld-border)" }}>
                <button
                  onClick={() => setStage(2)}
                  disabled={!checkDone}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0202ff] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:bg-[#0101dd] disabled:opacity-40"
                >
                  {checkDone ? "Continue to practice" : "Answer both to continue"}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </LeadSection>
          )}

          {stage === 2 && (
            <LeadSection label={`Practice · ${ACADEMY.practice.title}`} description="A scripted conversation with Atreus, so the first attempt is not on a client.">
              <div className="px-5 py-4">
                <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--ld-border)", background: "var(--ld-panel)" }}>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                    The situation
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed" style={{ color: "var(--ld-text)" }}>
                    {ACADEMY.practice.setup}
                  </p>
                </div>

                <div className="mt-3 space-y-2">
                  {turns.slice(0, revealed).map((turn, i) => (
                    <div
                      key={i}
                      className={`rounded-xl px-3 py-2.5 text-[11px] leading-relaxed ${
                        turn.from === "Atreus" ? "border" : "bg-[#0202ff] text-white"
                      }`}
                      style={turn.from === "Atreus" ? { borderColor: "var(--ld-border)", color: "var(--ld-text)" } : undefined}
                    >
                      <p
                        className={`mb-1 text-[9px] font-bold uppercase tracking-wider ${
                          turn.from === "Atreus" ? "" : "text-white/70"
                        }`}
                        style={turn.from === "Atreus" ? { color: "var(--ld-muted)" } : undefined}
                      >
                        {turn.from}
                      </p>
                      {turn.text}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => (practiceDone ? setStage(3) : setRevealed((r) => r + 1))}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0202ff] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0101dd]"
                >
                  {practiceDone ? "Finish practice" : "Continue the conversation"}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </LeadSection>
          )}

          {stage === 3 && (
            <LeadSection label={ACADEMY.signoff.title} description="A person signs this off. Nothing is auto-approved.">
              <div className="px-5 py-4">
                <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ borderColor: "var(--ld-border)" }}>
                  <div
                    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: "var(--ld-panel)", color: "var(--ld-muted)" }}
                  >
                    MR
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold" style={{ color: "var(--ld-text)" }}>
                      Marcus Reed · Shift Supervisor
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                      {ACADEMY.signoff.note}
                    </p>
                  </div>
                </div>

                {signed ? (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-[12px] font-bold text-emerald-800">Signed off</p>
                      <p className="text-[11px] leading-relaxed text-emerald-700">
                        Recorded against Ebony's learning record, the same place a review would
                        look. Week 2 opens next.
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setSigned(true)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0202ff] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0101dd]"
                  >
                    Approve and sign off
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </LeadSection>
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="ld-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: "var(--ld-accent)" }} />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
                The journey
              </p>
            </div>
            <p className="mt-1 text-[11px] font-semibold" style={{ color: "var(--ld-text)" }}>
              {ACADEMY.name}
            </p>
            <p className="text-[11px]" style={{ color: "var(--ld-muted)" }}>
              {ACADEMY.journey}
            </p>
            <div className="mt-3 space-y-2">
              {[
                { label: "The Flatbridge way", state: "In progress" },
                { label: "Baseline IT and logistics", state: "Week 2" },
                { label: "Client-specific onboarding", state: "Week 2" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2">
                  <p className="text-[11px]" style={{ color: "var(--ld-text)" }}>
                    {row.label}
                  </p>
                  <span className="text-[10px] font-medium" style={{ color: "var(--ld-muted)" }}>
                    {row.state}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border p-5" style={{ borderColor: "#f3d9b5", background: "#fffaf2" }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
              What is not in this journey yet
            </p>
            <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
              {ACADEMY.external}
            </p>
          </div>

          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              Why practice, not just video
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Watching a module changes what someone knows. Saying the sentence out loud, once,
              changes what they do at 4:40 pm on a Friday.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
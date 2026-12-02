/**
 * Act 6 — Flatbridge Academy.
 *
 * The onboarding journey as the product runs it: a module list, one lesson with
 * a video, a knowledge check and an Atreus practice conversation, recorded
 * against the development record. External completions are labelled honestly.
 */
import React, { useState } from "react";
import {
  Play, Check, Lock, Sparkles, ArrowRight, CheckCircle2, GraduationCap,
} from "lucide-react";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import SourceChip from "@/components/explore/board/SourceChip";
import { ACADEMY, ACTS, DATA_SOURCES, HEROES } from "@/lib/exploreBoardDemo";

function ModuleRow({ module, index }) {
  const done = module.status === "done";
  const current = module.status === "current";
  const locked = module.status === "locked";
  return (
    <div
      className={`flex items-start gap-3 px-5 py-3 ${
        current ? "bg-[#0202ff]/[0.05]" : ""
      }`}
    >
      <span
        className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
          done
            ? "bg-emerald-600 text-white"
            : current
            ? "bg-[#0202ff] text-white"
            : "bg-muted text-[var(--ld-muted)]"
        }`}
      >
        {done ? <Check className="h-3 w-3" /> : locked ? <Lock className="h-2.5 w-2.5" /> : index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-[12.5px] font-semibold leading-snug ${
            locked ? "text-[var(--ld-muted)]" : "text-[var(--ld-text)]"
          }`}
        >
          {module.title}
        </p>
        <p className="mt-0.5 text-[10.5px] text-[var(--ld-muted)]">{module.kind}</p>
      </div>
      {current && (
        <span className="flex-shrink-0 rounded-full bg-[#0202ff] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
          Now
        </span>
      )}
    </div>
  );
}

export default function ActAcademy() {
  const act = ACTS[5];
  const [answer, setAnswer] = useState(null);
  const [practising, setPractising] = useState(false);
  const lesson = ACADEMY.lesson;
  const answered = answer != null;
  const correct = answered && answer === lesson.check.correct;

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.academy}
        tiles={[
          { label: "Journey", value: "5", hint: "modules in week one" },
          { label: "Boot camp", value: "2 wks", hint: "the Flatbridge way" },
          { label: "This module", value: "6 min", hint: "watch · check · practise" },
          { label: "Recorded", value: "1", hint: "development record" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          <LeadSection label={ACADEMY.journey} description={ACADEMY.assigned}>
            <div className="divide-y divide-[var(--ld-border)]">
              {ACADEMY.modules.map((m, i) => (
                <ModuleRow key={m.title} module={m} index={i} />
              ))}
            </div>
            <div className="border-t border-[var(--ld-border)] px-5 py-3">
              <div className="flex items-center justify-between text-[10.5px] text-[var(--ld-muted)]">
                <span>Journey progress</span>
                <span className="font-semibold tabular-nums text-[var(--ld-text)]">40%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--ld-border)]">
                <div className="h-full rounded-full bg-[#0202ff]" style={{ width: "40%" }} />
              </div>
            </div>
          </LeadSection>

          <div className="rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-[var(--ld-text)]">
                  External courses · Alison
                </p>
                <p className="mt-0.5 text-[11px] leading-[1.45] text-[var(--ld-muted)]">
                  {DATA_SOURCES.find((s) => s.name === "External course completions").detail}
                </p>
              </div>
              <SourceChip status="manual" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <LeadSection
            label={`${lesson.title} · ${lesson.minutes} min`}
            description="Video, then a knowledge check, then the conversation."
          >
            <div className="px-5 py-4">
              <div className="relative overflow-hidden rounded-xl">
                <img src={lesson.video} alt="" className="h-40 w-full object-cover sm:h-48" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                <button
                  className="absolute inset-0 flex items-center justify-center"
                  aria-label="Play lesson video"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg">
                    <Play className="ml-0.5 h-5 w-5 text-neutral-900" />
                  </span>
                </button>
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-white/80">
                    Flatbridge Academy · module 3
                  </span>
                  <span className="rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white/80">2:14</span>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {lesson.body.map((p) => (
                  <p key={p} className="text-[12.5px] leading-[1.6] text-[var(--ld-text)]">
                    {p}
                  </p>
                ))}
              </div>
            </div>
          </LeadSection>

          <LeadSection label="Knowledge check" description="One question before the practice — wrong answers are explained, not scored.">
            <div className="px-5 py-4">
              <p className="text-[12.5px] font-medium leading-snug text-[var(--ld-text)]">
                {lesson.check.question}
              </p>
              <div className="mt-2.5 space-y-1.5">
                {lesson.check.options.map((option, i) => {
                  const chosen = answer === i;
                  const isCorrect = i === lesson.check.correct;
                  const showCorrect = answered && isCorrect;
                  return (
                    <button
                      key={option}
                      onClick={() => setAnswer(i)}
                      className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-[12px] leading-snug transition-colors ${
                        showCorrect
                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                          : chosen
                          ? "border-amber-300 bg-amber-50 text-amber-900"
                          : "border-[var(--ld-border)] text-[var(--ld-text)] hover:bg-[var(--ld-panel)]"
                      }`}
                    >
                      <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border border-current text-[8px] font-bold">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
              {answered && (
                <div
                  className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 ${
                    correct ? "bg-emerald-50" : "bg-amber-50"
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${
                      correct ? "text-emerald-600" : "text-amber-600"
                    }`}
                  />
                  <p
                    className={`text-[11.5px] leading-[1.5] ${
                      correct ? "text-emerald-900" : "text-amber-900"
                    }`}
                  >
                    {correct ? lesson.check.feedback : "Not quite — the client needs a specific answer and a time. Try again."}
                  </p>
                </div>
              )}
            </div>
          </LeadSection>

          <LeadSection
            label="Practice with Atreus"
            description="The same conversation, run before it happens on the floor."
          >
            <div className="px-5 py-4">
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[var(--ld-accent-soft)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--ld-accent)]" />
                </span>
                <p className="text-[12px] leading-[1.55] text-[var(--ld-text)]">{lesson.practice.opener}</p>
              </div>

              {!practising ? (
                <button
                  onClick={() => setPractising(true)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0202ff] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0101dd]"
                >
                  Start the role-play
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="mt-3 space-y-2">
                  {lesson.practice.turns.map((turn, i) => {
                    const mine = turn.from === "you";
                    return (
                      <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-[11.5px] leading-[1.5] ${
                            mine
                              ? "bg-[#0202ff] text-white"
                              : "bg-[var(--ld-panel)] text-[var(--ld-text)] ring-1 ring-[var(--ld-border)]"
                          }`}
                        >
                          {turn.text}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-3 flex items-start gap-2 border-t border-[var(--ld-border)] pt-3">
                <GraduationCap className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--ld-muted)]" />
                <p className="text-[11px] leading-[1.5] text-[var(--ld-muted)]">{ACADEMY.completion}</p>
              </div>
            </div>
          </LeadSection>
        </div>
      </div>

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
import React, { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_QUESTIONS = [
  {
    q: "How confident do you feel about this after working through it?",
    options: ["Confident", "Getting there", "Not yet"],
  },
  {
    q: "Would the team notice a difference in the next two weeks?",
    options: ["Yes", "Possibly", "No"],
  },
];

/** Signal activity: real questions, local answers, nothing submitted. */
export default function TheaterApplySignal({ mission }) {
  const questions = mission.content?.questions || DEFAULT_QUESTIONS;
  const [answers, setAnswers] = useState({});

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
        <ClipboardCheck className="h-3.5 w-3.5" />
        Simulated signal · answers stay in this page and are never submitted
      </div>

      {questions.map((question, qi) => (
        <fieldset key={question.q} className="rounded-xl border border-border bg-card p-3.5">
          <legend className="px-1 text-[12.5px] font-bold leading-snug">
            {qi + 1}. {question.q}
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {question.options.map((option) => {
              const chosen = answers[qi] === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setAnswers((prev) => ({ ...prev, [qi]: option }))}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    chosen
                      ? "border-[#0202ff] bg-[#0202ff] text-white"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
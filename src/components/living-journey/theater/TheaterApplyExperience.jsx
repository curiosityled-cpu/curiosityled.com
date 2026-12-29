import React, { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_STEPS = [
  "Name the situation you will use for this.",
  "Do it in the flow of a real shift, not in a meeting room.",
  "Ask one person afterwards what they noticed.",
];

/** Experience activity: a real-world commitment, rehearsed as a checklist. */
export default function TheaterApplyExperience({ mission }) {
  const steps = mission.content?.checklist || DEFAULT_STEPS;
  const [checked, setChecked] = useState({});

  const toggle = (index) => setChecked((prev) => ({ ...prev, [index]: !prev[index] }));
  const done = steps.filter((_, i) => checked[i]).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
        <Sparkles className="h-3.5 w-3.5" />
        Simulated experience · this checklist is a rehearsal, not a record
      </div>

      <ul className="space-y-2">
        {steps.map((step, index) => {
          const isChecked = !!checked[index];
          return (
            <li key={step}>
              <button
                type="button"
                onClick={() => toggle(index)}
                aria-pressed={isChecked}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-[13px] leading-relaxed transition-colors",
                  isChecked
                    ? "border-emerald-300 bg-emerald-50/70 text-emerald-950"
                    : "border-border bg-card hover:border-foreground/20"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border",
                    isChecked ? "border-emerald-500 bg-emerald-500 text-white" : "border-border"
                  )}
                >
                  {isChecked && <Check className="h-3 w-3" />}
                </span>
                {step}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="text-[11px] font-semibold text-muted-foreground">
        {done} of {steps.length} rehearsed
      </p>
    </div>
  );
}
import React from "react";
import { CheckCircle2 } from "lucide-react";
import PhoneFrame from "@/components/explore/demo/screens/PhoneFrame";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The frontline check-in, as the worker actually sees it.
 *
 * Two questions come from his title — a Logistics Operations Tracking
 * Representative — and two are written for the shift by Atreus. Nothing here is
 * asked of a manager: no leadership measures, no "how is your week going".
 */

const SCALE = [1, 2, 3, 4, 5];

const LOADS = ["None", "A few", "About half", "Most", "All of them"];
const LOADS_ANSWER = "Most";

function Scale({ value }) {
  return (
    <div className="flex gap-1.5">
      {SCALE.map((n) => (
        <div
          key={n}
          className={`flex h-7 flex-1 items-center justify-center rounded-lg border text-[11px] font-semibold ${
            n === value
              ? "border-[#0202ff] bg-[#0202ff] text-white"
              : "border-gray-200 bg-white text-gray-700"
          }`}
        >
          {n}
        </div>
      ))}
    </div>
  );
}

function Question({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11.5px] font-medium leading-snug text-gray-900">{label}</p>
      {children}
      {hint && <p className="text-[9px] text-gray-400">{hint}</p>}
    </div>
  );
}

export default function IcCheckInScreen({ step, activeAction, onAction, onInert }) {
  if (step?.variant === "done") {
    return (
      <PhoneFrame url="curiosityled.ai/ic-checkin?token=…">
        <div className="flex h-[600px] flex-col items-center justify-center bg-gray-50 px-4">
          <div className="w-full rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-500" />
            <h1 className="text-lg font-semibold text-gray-900">Check-in saved</h1>
            <p className="mt-1 text-sm text-gray-500">
              Thanks, Marcus! Your check-in was recorded.
            </p>
            <div className="mt-4">
              <DemoControl
                id="ic-done"
                activeAction={activeAction}
                onAction={onAction}
                onInert={onInert}
                className="w-full rounded-lg bg-[#0202ff] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0101dd]"
              >
                Done
              </DemoControl>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-gray-400">
            Curiosity Led · Frontline Check-in
          </p>
        </div>
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame url="curiosityled.ai/ic-checkin?token=8f3a…">
      <div className="h-[600px] overflow-y-auto bg-gray-50 px-3 py-3">
        <div className="space-y-3.5 rounded-2xl border border-gray-200 bg-white p-3.5">
          <div>
            <h1 className="text-base font-semibold text-gray-900">Daily Check-in</h1>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Hi Marcus — a quick check-in. · Logistics · Shift A
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 px-2.5 py-1.5">
            <p className="text-[9.5px] leading-snug text-gray-500">
              Two questions for your role, two written for today&rsquo;s shift by Atreus.
            </p>
          </div>

          <Question
            label="How many assigned loads did you complete during this shift?"
            hint="Logistics Operations Tracking Representative"
          >
            <div className="grid grid-cols-3 gap-1.5">
              {LOADS.map((option) => (
                <div
                  key={option}
                  className={`rounded-lg border px-1 py-1.5 text-center text-[10px] font-medium ${
                    option === LOADS_ANSWER
                      ? "border-[#0202ff] bg-[#0202ff] text-white"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  {option}
                </div>
              ))}
            </div>
          </Question>

          <Question
            label="How confident are you that the work you completed followed the required quality and safety procedures?"
            hint="1 = not at all · 5 = completely"
          >
            <Scale value={4} />
          </Question>

          <div className="border-t border-dashed border-gray-200 pt-3">
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
              Written for today
            </p>
            <div className="space-y-3.5">
              <Question label="How is your energy holding up on this shift?">
                <Scale value={3} />
              </Question>
              <Question label="If something went wrong today, would you feel safe saying so?">
                <Scale value={4} />
              </Question>
            </div>
          </div>

          <DemoControl
            id="ic-submit"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="w-full rounded-lg bg-[#0202ff] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0101dd]"
          >
            Submit check-in
          </DemoControl>
        </div>

        <p className="mt-3 text-center text-[10px] text-gray-400">
          Curiosity Led · Frontline Check-in
        </p>
      </div>
    </PhoneFrame>
  );
}
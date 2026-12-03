import React from "react";
import { CheckCircle2 } from "lucide-react";
import PhoneFrame from "@/components/explore/demo/screens/PhoneFrame";
import DemoControl from "@/components/explore/demo/DemoControl";
import { CHECK_IN_PRESETS } from "@/lib/checkInPresets";

/**
 * The frontline check-in, as the worker actually sees it: a private page opened
 * from the Teams link, rebuilt to the same markup as /ic-checkin — the same
 * white card on grey, the same 1–5 buttons, the same submit and confirmation.
 */

const MEASURES = CHECK_IN_PRESETS.balance.measures;
const SCORES = { energy: 3, confidence: 3, focus: 3, load: 4, growth: 3 };

const WORK_OPTIONS = ["All of it", "Most of it", "About half", "Less than half"];
const WORK_ANSWER = "Most of it";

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
              Hi Marcus — a quick check-in. · Warehouse · Shift A
            </p>
          </div>

          {MEASURES.map((measure) => (
            <div key={measure.key} className="space-y-1.5">
              <div>
                <p className="text-[11.5px] font-medium text-gray-900">
                  {measure.emoji ? `${measure.emoji} ` : ""}
                  {measure.label}
                </p>
                <p className="text-[9.5px] text-gray-500">{measure.desc}</p>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className={`flex h-7 flex-1 items-center justify-center rounded-lg border text-[11px] font-medium ${
                      n === SCORES[measure.key]
                        ? "border-[#0202ff] bg-[#0202ff] text-white"
                        : "border-gray-200 bg-white text-gray-700"
                    }`}
                  >
                    {n}
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="space-y-1.5">
            <p className="text-[11.5px] font-medium text-gray-900">
              How much of your planned work did you get through?
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {WORK_OPTIONS.map((option) => (
                <div
                  key={option}
                  className={`rounded-lg border px-2 py-1.5 text-center text-[10.5px] font-medium ${
                    option === WORK_ANSWER
                      ? "border-[#0202ff] bg-[#0202ff] text-white"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  {option}
                </div>
              ))}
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
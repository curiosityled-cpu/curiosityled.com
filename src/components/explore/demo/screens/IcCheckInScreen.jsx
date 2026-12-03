import React from "react";
import { CheckCircle2 } from "lucide-react";
import PhoneFrame from "@/components/explore/demo/screens/PhoneFrame";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The frontline check-in, as the worker actually sees it: a private page opened
 * from the Teams link, rebuilt to the same markup as /ic-checkin.
 *
 * The questions are the ones this role is configured with — a logistics tracking
 * rep gets loads and safety, not a manager's 1:1 question, and not a course.
 */

const KPIS = [
  {
    id: "loads",
    text: "How many assigned loads did you complete during this shift?",
    type: "Likert",
    value: 4,
  },
  {
    id: "quality",
    text: "How confident are you that the work you completed followed the required quality and safety procedures?",
    type: "1–5",
    value: 4,
  },
];

const WELLBEING = [
  { id: "energy", label: "Energy and Fatigue (Burnout)", value: 3 },
  { id: "safety", label: "Support and Psychological Safety", value: 3 },
];

function Scale({ value }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <div
          key={n}
          className={`flex h-7 flex-1 items-center justify-center rounded-lg border text-[11px] font-medium ${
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
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-base font-semibold text-gray-900">Daily Check-in</h1>
              <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-gray-600">
                Daily
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] leading-snug text-gray-500">
              Hi Marcus — a quick check-in.
            </p>
            <p className="text-[10px] text-gray-400">
              Logistics operations tracking rep · Shift A
            </p>
          </div>

          {KPIS.map((kpi, i) => (
            <div key={kpi.id} className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11.5px] font-medium leading-snug text-gray-900">{kpi.text}</p>
                <span className="mt-0.5 flex-shrink-0 rounded bg-amber-50 px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-amber-700">
                  Required
                </span>
              </div>
              <p className="text-[9px] uppercase tracking-wide text-gray-400">
                KPI {i + 1} · {kpi.type}
              </p>
              <Scale value={kpi.value} />
            </div>
          ))}

          <div className="h-px bg-gray-100" />

          {WELLBEING.map((measure) => (
            <div key={measure.id} className="space-y-1.5">
              <p className="text-[11.5px] font-medium leading-snug text-gray-900">
                {measure.label}
              </p>
              <Scale value={measure.value} />
            </div>
          ))}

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
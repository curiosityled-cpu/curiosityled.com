import React from "react";
import { ArrowRight, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

const LENSES = ["Enterprise", "Talent", "Workforce"];

const TONES = {
  risk: "border-red-200 bg-red-50 text-red-700",
  good: "border-emerald-200 bg-emerald-50 text-emerald-700",
  quiet: "border-gray-200 bg-gray-50 text-gray-600",
};

function SummaryBox({ label, value, tone }) {
  return (
    <div className={`rounded-xl border px-3 py-2.5 ${TONES[tone]}`}>
      <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] opacity-70">{label}</p>
      <p className="mt-0.5 text-lg font-bold leading-none">{value}</p>
    </div>
  );
}

/**
 * The Executive Briefing, with the hub's one hand-off: "Deeper Insights" is the
 * control the walkthrough asks the visitor to press to move forward.
 */
export default function HubExecutiveBriefing({ data, activeAction, onAction, onInert }) {
  const { atRisk, highPotential, leaders, signals, competency, risk, narrative } = data;

  return (
    <div className="space-y-3">
      <div className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
        {LENSES.map((lens) => (
          <span
            key={lens}
            className={`rounded-md px-3 py-1 text-[11.5px] font-semibold ${
              lens === "Enterprise" ? "bg-[#0202ff] text-white" : "text-gray-500"
            }`}
          >
            {lens}
          </span>
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-3.5">
          <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-50">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[13.5px] font-semibold text-gray-900">Executive Briefing</h3>
            <p className="text-[11px] text-gray-500">
              A concise readout for leadership — what changed, evidence, context, and next steps
            </p>
          </div>
          <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-gray-400">
            <RefreshCw className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="px-5 py-4">
          <div className="grid grid-cols-3 gap-2.5">
            <SummaryBox label="At-risk leaders" value={atRisk} tone="risk" />
            <SummaryBox label="High-potential" value={highPotential} tone="good" />
            <SummaryBox label="Assessments" value={leaders} tone="quiet" />
          </div>

          <p className="mt-3 text-[12px] leading-[1.55] text-gray-700">{narrative}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-gray-500">
            <span>At-risk leaders: {atRisk} below 60%</span>
            <span>High-potential: {highPotential} at 85%+</span>
            <span>Signal coverage: {signals} of 5 domains connected</span>
          </div>

          <div className="mt-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5 text-[11.5px] leading-[1.5] text-gray-600">
            Generated from this cycle's check-ins and assessments. Evidence sits beside every claim, and
            nothing here names an individual.
          </div>

          <div className="mt-3 rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-red-500">Top risks</p>
            <div className="mt-1.5 flex items-start gap-2">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-red-500" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-gray-900">
                  <span className="rounded bg-red-500 px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-wide text-white">
                    {risk.severity}
                  </span>
                  {risk.title}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-600">
                  Org-wide decision-making average is {competency.dm}%, below the 65% target.
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#0202ff]">Ask Atreus →</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
            <p className="text-[10.5px] text-gray-400">Enterprise lens · updated 10:26 PM</p>
            <DemoControl
              id="deeper-insights"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Deeper Insights <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </div>
      </div>
    </div>
  );
}
import React from "react";
import { AlertTriangle, Info, RefreshCw, Sparkles } from "lucide-react";

/**
 * The Executive Briefing card: headline, three callouts, the narrative lines,
 * the strategic context, and the top risk — all rewritten per lifecycle stage.
 */

export default function HubBriefing({ briefing, stageLabel }) {
  const callouts = [
    { label: "At-risk leaders", value: briefing.kpi.atRisk, tone: "down" },
    { label: "High-potential", value: briefing.kpi.highPotential, tone: "up" },
    { label: "Assessments", value: briefing.kpi.assessments, tone: "flat" },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="px-5 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 flex-shrink-0 text-purple-600" />
              <h3 className="text-sm font-semibold text-gray-900">Executive Briefing</h3>
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              A concise readout for leadership — what changed, evidence, context, and next steps
            </p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
              {stageLabel}
            </span>
            <RefreshCw className="h-3.5 w-3.5 text-purple-400" />
          </div>
        </div>

        <h3 className="mb-3 text-base font-semibold leading-snug text-gray-900">
          {briefing.headline}
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {callouts.map((callout) => (
            <div key={callout.label} className="rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500">
                {callout.label}
              </p>
              <p
                className={`text-lg font-bold leading-tight ${
                  callout.tone === "up"
                    ? "text-emerald-600"
                    : callout.tone === "down"
                    ? "text-red-500"
                    : "text-gray-900"
                }`}
              >
                {callout.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2.5 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5">
          <p className="text-xs leading-relaxed text-gray-700">{briefing.intro}</p>
          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 py-1 sm:grid-cols-2">
            {briefing.kv.map((line) => (
              <div key={line.k} className="flex items-baseline gap-2 text-xs">
                <span className="flex-shrink-0 font-medium text-gray-500">{line.k}:</span>
                <span className="text-gray-800">{line.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/40 p-4">
          <p className="flex items-center gap-1 text-xs font-semibold text-purple-900">
            <Sparkles className="h-3 w-3 text-purple-500" />
            Strategic Context
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-gray-700">{briefing.context}</p>
          <p className="mt-2 flex items-center gap-1 text-[10px] text-gray-400">
            <Info className="h-3 w-3" />
            AI-generated synthesis of the connected signals. Intended for development conversation
            prep — not sole decision criteria.
          </p>
        </div>

        <div className="mt-4 border-t border-gray-100 pt-4">
          <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-red-700">
            <AlertTriangle className="h-3 w-3" />
            Top Risks
          </p>
          <div className="w-full rounded-lg border border-red-100 bg-red-50 p-2.5 text-left">
            <div className="mb-0.5 flex items-center gap-1.5">
              <span className="rounded bg-red-600 px-1.5 py-0 text-[10px] font-semibold text-white">
                {briefing.risk.severity}
              </span>
              <span className="truncate text-xs font-semibold text-red-800">
                {briefing.risk.title}
              </span>
            </div>
            <p className="text-[10px] text-red-600">{briefing.risk.description}</p>
            <p className="mt-0.5 text-[10px] text-red-400">Ask Atreus →</p>
          </div>
        </div>
      </div>
    </div>
  );
}
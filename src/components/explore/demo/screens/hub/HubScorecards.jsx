import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  Database,
  Info,
  Users,
} from "lucide-react";

/**
 * The four scorecards and the priority rail beneath them. Every value comes
 * from the selected lifecycle stage, so choosing a stage moves the numbers.
 */

const HOW_MEASURED = {
  health:
    "Weighted average of decision quality, situational intelligence and goal execution for the assessed leaders in scope.",
  risk: "Leaders with two or more risk flags on their latest assessment, or a capability score below 60%.",
  bench: "Ready-now successors weighted by role criticality, over the number of critical roles assessed.",
  confidence:
    "Share of the five hub signals connected and current: HRIS, assessments, goals, learning and engagement.",
};

const PRIORITY_TONE = {
  red: "bg-red-100 text-red-800 border-red-200",
  amber: "bg-amber-100 text-amber-800 border-amber-200",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
  slate: "bg-slate-100 text-slate-600 border-slate-200",
};

const PRIORITY_DOT = {
  red: "bg-red-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  slate: "bg-slate-400",
};

function Scorecard({ id, icon: Icon, value, label, note, sub, valueClass, onHow, open }) {
  return (
    <div className="relative rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-gray-700">{label}</span>
        <Icon className="h-4 w-4 text-gray-400" />
      </div>
      <div className={`text-2xl font-bold leading-none ${valueClass}`}>{value}</div>
      <div className="mt-1 text-[11px] font-medium leading-snug text-gray-600">{note}</div>
      {sub && <div className="mt-0.5 text-[10px] leading-snug text-gray-400">{sub}</div>}
      <button
        type="button"
        onClick={() => onHow(open ? null : id)}
        className="mt-2 flex items-center gap-1 text-[10px] text-gray-400 transition-colors hover:text-gray-600"
      >
        <Info className="h-2.5 w-2.5" />
        How measured
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-gray-200 bg-white p-2.5 text-[10px] leading-relaxed text-gray-600 shadow-sm">
          {HOW_MEASURED[id]}
          <button
            type="button"
            onClick={() => onHow(null)}
            className="mt-1 block text-gray-400 hover:text-gray-600"
          >
            Close ×
          </button>
        </div>
      )}
    </div>
  );
}

export default function HubScorecards({ data }) {
  const [openHow, setOpenHow] = useState(null);
  const [openPriority, setOpenPriority] = useState(null);

  const riskCount = Number(data.risk.value) || 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Scorecard
          id="health"
          icon={Activity}
          value={data.health.value}
          label="Leadership Health"
          note={data.health.note}
          sub={data.health.sub}
          valueClass="text-amber-600"
          onHow={setOpenHow}
          open={openHow === "health"}
        />
        <Scorecard
          id="risk"
          icon={AlertTriangle}
          value={data.risk.value}
          label="Immediate Risk"
          note={data.risk.note}
          sub={data.risk.sub}
          valueClass={riskCount > 0 ? "text-red-600" : "text-emerald-600"}
          onHow={setOpenHow}
          open={openHow === "risk"}
        />
        <Scorecard
          id="bench"
          icon={Users}
          value={data.bench.value}
          label="Succession Coverage"
          note={data.bench.note}
          valueClass="text-emerald-600"
          onHow={setOpenHow}
          open={openHow === "bench"}
        />
        <Scorecard
          id="confidence"
          icon={Database}
          value={`${data.confidence.pct}%`}
          label="Data Confidence"
          note={data.confidence.note}
          sub={data.confidence.sub}
          valueClass="text-gray-900"
          onHow={setOpenHow}
          open={openHow === "confidence"}
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Priority Areas</p>
        <div className="flex flex-wrap gap-2">
          {data.priorities.map((priority) => (
            <button
              key={priority.label}
              type="button"
              onClick={() =>
                setOpenPriority(openPriority === priority.label ? null : priority.label)
              }
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                PRIORITY_TONE[priority.tone]
              }`}
            >
              <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${PRIORITY_DOT[priority.tone]}`} />
              {priority.label}
              <ChevronDown
                className={`h-3 w-3 transition-transform ${
                  openPriority === priority.label ? "rotate-180" : ""
                }`}
              />
            </button>
          ))}
        </div>

        {openPriority && (
          <div className="mt-1 flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs leading-relaxed text-gray-700 shadow-sm">
            <p>{data.briefing.context}</p>
            <span className="flex flex-shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-indigo-600">
              View detail
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
import React from "react";
import { Users } from "lucide-react";

/**
 * The section under the briefing. The lens decides what it shows: leadership
 * health for the enterprise view, the bench for the talent view, and retention
 * for the workforce view — all read from the selected lifecycle stage.
 */

const HEALTH_ROWS = [
  { key: "atRisk", label: "At risk", bar: "bg-red-500", text: "text-red-600" },
  { key: "developing", label: "Developing", bar: "bg-amber-500", text: "text-amber-600" },
  { key: "onTrack", label: "On track", bar: "bg-emerald-500", text: "text-emerald-600" },
];

export default function HubOrgHealth({ data, mode }) {
  const total =
    data.orgHealth.atRisk + data.orgHealth.developing + data.orgHealth.onTrack + data.orgHealth.noData;

  if (mode === "talent") {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Talent Pipeline</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Ready-now depth by role, weighted by criticality
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {data.talent.map((row) => (
            <div key={row.role} className="flex items-center gap-3 py-2.5">
              <span className="w-32 flex-shrink-0 truncate text-xs font-medium text-gray-800">
                {row.role}
              </span>
              <span className="w-16 flex-shrink-0 text-xs font-semibold text-gray-900">
                {row.ready}
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-gray-500">{row.note}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "workforce") {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Workforce Stability &amp; Retention</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Retention signals and how they track leadership effectiveness
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {data.workforce.map((row) => (
            <div key={row.label} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-gray-800">
                {row.label}
              </span>
              <span className="w-16 flex-shrink-0 text-right text-xs font-semibold text-gray-900">
                {row.value}
              </span>
              <span className="w-40 flex-shrink-0 truncate text-[11px] text-gray-500">
                {row.note}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Organizational Leadership Health</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Where the leadership population sits this cycle
          </p>
        </div>
        <span className="flex flex-shrink-0 items-center gap-1 text-[11px] text-gray-400">
          <Users className="h-3 w-3" />
          {total - data.orgHealth.noData} of {total} leaders assessed
        </span>
      </div>

      <div className="space-y-2.5">
        {HEALTH_ROWS.map((row) => {
          const count = data.orgHealth[row.key];
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <div key={row.key} className="flex items-center gap-3">
              <span className="w-20 flex-shrink-0 text-xs text-gray-600">{row.label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <span className={`w-8 flex-shrink-0 text-right text-xs font-semibold ${row.text}`}>
                {count}
              </span>
              <span className="w-9 flex-shrink-0 text-right text-[11px] tabular-nums text-gray-400">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>

      {data.orgHealth.noData > 0 && (
        <p className="mt-3 text-[11px] text-gray-400">
          {data.orgHealth.noData} leader{data.orgHealth.noData === 1 ? "" : "s"} have no assessment
          this cycle and are excluded from the split.
        </p>
      )}
    </div>
  );
}
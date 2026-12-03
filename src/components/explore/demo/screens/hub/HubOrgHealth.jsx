import React from "react";
import { BarChart2 } from "lucide-react";

const ROWS = [
  { key: "dm", label: "Decision making" },
  { key: "si", label: "Situational intelligence" },
  { key: "comm", label: "Communication" },
  { key: "pm", label: "Performance management" },
];

const TARGET = 65;

/** The capability half of the hub: four competencies against the 65% target. */
export default function HubOrgHealth({ data }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3">
        <BarChart2 className="h-3.5 w-3.5 text-[#0202ff]" />
        <div>
          <h3 className="text-[12.5px] font-semibold text-gray-900">Organizational Leadership Health</h3>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Weighted capability averages across {data.leaders} assessed leaders.
          </p>
        </div>
      </div>

      <div className="space-y-3 px-5 py-4">
        {ROWS.map((row) => {
          const value = data.competency[row.key];
          const below = value < TARGET;
          return (
            <div key={row.key}>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-gray-700">{row.label}</span>
                <span className={`font-semibold tabular-nums ${below ? "text-red-600" : "text-emerald-600"}`}>
                  {value}%
                </span>
              </div>
              <div className="relative h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`h-full rounded-full ${below ? "bg-red-400" : "bg-emerald-500"}`}
                  style={{ width: `${value}%` }}
                />
                <span
                  className="absolute top-0 h-2 w-px bg-gray-400"
                  style={{ left: `${TARGET}%` }}
                  aria-hidden
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 px-5 py-2.5">
        <p className="text-[10.5px] text-gray-400">Target: {TARGET}% per competency</p>
        <p className="text-[11px] font-semibold text-[#0202ff]">Ask Atreus how to close the gap →</p>
      </div>
    </div>
  );
}
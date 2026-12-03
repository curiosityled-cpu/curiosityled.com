import React from "react";
import { ShieldAlert } from "lucide-react";

const TRENDS = [
  {
    id: "energy",
    label: "Energy trends",
    window: "14-day",
    bars: [40, 44, 38, 46, 52, 48, 44, 41, 38, 42, 46, 49, 45, 43],
  },
  {
    id: "overload",
    label: "Overload risk distribution",
    window: "14-day",
    bars: [12, 14, 18, 16, 22, 26, 24, 28, 31, 29, 33, 36, 34, 32],
  },
  {
    id: "confidence",
    label: "Confidence & resilience trends",
    window: "28-day",
    bars: [52, 50, 48, 50, 54, 56, 53, 51, 55, 58, 57, 59, 61, 60],
  },
];

/** Footer trends and the privacy floor the whole hub sits on. */
export default function HubTrends({ data }) {
  return (
    <div className="space-y-2.5">
      {TRENDS.map((trend) => (
        <div
          key={trend.id}
          className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-semibold text-gray-800">{trend.label}</p>
            <p className="text-[10px] text-gray-400">
              {trend.window} rolling · {data.leaders} managers contributing
            </p>
          </div>

          <div className="flex h-8 items-end gap-1">
            {trend.bars.map((height, i) => (
              <span
                key={i}
                className="w-1.5 rounded-sm bg-indigo-400/70"
                style={{ height: `${Math.max(12, height)}%` }}
              />
            ))}
          </div>

          <div className="flex flex-shrink-0 items-center rounded-md border border-gray-200 p-0.5">
            {["14-day", "28-day"].map((option) => (
              <span
                key={option}
                className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                  option === trend.window ? "bg-[#0202ff] text-white" : "text-gray-400"
                }`}
              >
                {option}
              </span>
            ))}
          </div>
        </div>
      ))}

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
        <div>
          <p className="text-[11.5px] font-semibold text-amber-800">Data suppressed for privacy</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-amber-700">
            Organisational insights require at least 5 managers to prevent identification. Currently:{" "}
            {data.leaders} managers. Minimum required: 5.
          </p>
        </div>
      </div>
    </div>
  );
}
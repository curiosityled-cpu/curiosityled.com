import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

function toneFor(value) {
  if (value >= 80) return "#059669";
  if (value >= 50) return "#d97706";
  return "#e11d48";
}

/**
 * The headline number. It measures the documentation, never the company, and the
 * copy under it says so on screen.
 */
export default function ReadinessIndexCard({ readiness }) {
  const { overall, dimensions } = readiness;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_1fr]">
        <div className="lg:border-r lg:border-gray-100 lg:pr-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-gray-500">
            Documentation readiness
          </p>
          <div className="mt-2 flex items-end gap-1.5">
            <span className="text-5xl font-extrabold leading-none tracking-tight tabular-nums text-gray-900">
              {overall}
            </span>
            <span className="mb-1.5 text-base font-semibold text-gray-400">/ 100</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${overall}%`, backgroundColor: toneFor(overall) }}
            />
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-gray-500">
            How much of this documentation is designed, mapped, evidenced and closed out.
            It is a working measure, not an audit score and not an opinion on compliance.
          </p>
          <Link
            to="/compliance/package"
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#0202ff] hover:underline"
          >
            Open the readiness package
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {dimensions.map((dimension) => (
            <div key={dimension.key} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-semibold text-gray-700">{dimension.label}</p>
                <span className="text-sm font-bold tabular-nums text-gray-900">{dimension.value}%</span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-gray-200/70">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${dimension.value}%`, backgroundColor: toneFor(dimension.value) }}
                />
              </div>
              <p className="mt-2 text-[11.5px] leading-snug text-gray-500">{dimension.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
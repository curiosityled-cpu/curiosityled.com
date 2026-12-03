import React from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { ShieldCheck } from "lucide-react";

/**
 * Manager Wellbeing Intelligence: aggregate, anonymised signals from check-ins.
 * Category B only — the card says so twice, and a group under five is never
 * shown. The numbers follow the selected lifecycle stage.
 */

const METRICS = [
  { key: "engagers", label: "Active engagers (14d)" },
  { key: "stretched", label: "Stretched frequently" },
  { key: "stall", label: "Learning stall rate" },
  { key: "delegation", label: "Delegation gap rate" },
  { key: "friction", label: "Identity friction signals" },
];

function Trend({ title, window: windowLabel, data, stroke }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-semibold text-gray-700">{title}</p>
        <p className="text-[10px] text-gray-400">{windowLabel}</p>
      </div>
      <div className="mt-1.5">
        <ResponsiveContainer width="100%" height={64}>
          <LineChart data={data}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={stroke}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function HubWellbeing({ data }) {
  const wellbeing = data.wellbeing;
  const overload = wellbeing.overload;
  const overloadTotal = overload.low + overload.moderate + overload.high;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-sm font-semibold text-gray-900">Manager Wellbeing Intelligence</h3>
        <p className="mt-0.5 text-xs text-gray-500">
          Aggregate, anonymised signals from Atreus check-ins — Category B data only. No individual
          attribution.
        </p>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
        <p className="text-[11px] leading-relaxed text-emerald-800">
          Groups below five managers are suppressed. Nothing here is shown at an individual level.
        </p>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
        Category B — aggregated signals only. Individual check-in content, confidence history,
        identity friction and reflections stay private to each manager.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
        {METRICS.map((metric) => (
          <div key={metric.key} className="rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2">
            <p className="text-[10px] font-medium leading-snug text-gray-500">{metric.label}</p>
            <p className="mt-0.5 text-lg font-bold leading-none text-gray-900">
              {wellbeing[metric.key]}%
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Trend title="Energy trends" window="14-day window" data={wellbeing.energy} stroke="#0d9488" />
        <Trend
          title="Confidence & resilience"
          window="14-day window"
          data={wellbeing.confidenceTrend}
          stroke="#6366f1"
        />
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[11px] font-semibold text-gray-700">Overload risk distribution</p>
            <p className="text-[10px] text-gray-400">28-day composite</p>
          </div>
          <div className="mt-2 space-y-1.5">
            {[
              { label: "Low", value: overload.low, bar: "bg-emerald-500" },
              { label: "Moderate", value: overload.moderate, bar: "bg-amber-500" },
              { label: "High", value: overload.high, bar: "bg-red-500" },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className="w-14 flex-shrink-0 text-[10px] text-gray-500">{row.label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${row.bar}`}
                    style={{ width: `${Math.round((row.value / overloadTotal) * 100)}%` }}
                  />
                </div>
                <span className="w-7 flex-shrink-0 text-right text-[10px] tabular-nums text-gray-500">
                  {row.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 border-t border-gray-100 pt-3 text-[11px] leading-relaxed text-gray-500">
        These signals are meant for development support and workload conversation — not performance
        evaluation or disciplinary decisions.
      </p>
    </div>
  );
}
import React from "react";
import { RefreshCw, Shield, Users } from "lucide-react";

const TILE = "rounded-xl border border-gray-200 bg-white px-3.5 py-3 shadow-sm";

/** Manager Wellbeing Intelligence: aggregate, anonymised, and never per person. */
export default function HubWellbeing({ data }) {
  const { wellbeing: w, leaders } = data;
  const active = Math.max(1, Math.round((leaders * w.engagers) / 100));

  const cards = [
    { label: "Active engagers (14d)", value: `${w.engagers}%`, sub: `${active} of ${leaders} managers` },
    { label: "Stretched frequently", value: `${w.stretched}%`, sub: "Reported stretched 3.5x in 14 days" },
    { label: "Learning stall rate", value: `${w.stall}%`, sub: "No learning activity in 7+ days" },
    { label: "Delegation gap rate", value: `${w.delegation}%`, sub: "Declared intent didn't match behaviour (7d)" },
    { label: "Identity friction signals", value: `${w.friction}%`, sub: "Reporting role/identity friction this week" },
    { label: "Load climbing 3+ days", value: `${w.load}%`, sub: "Load up three days running" },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[12.5px] font-semibold text-gray-900">Manager Wellbeing Intelligence</h3>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Aggregate, anonymised signals from Atreus check-ins — Category B data only. No individual
            attribution.
          </p>
        </div>
        <span className="flex flex-shrink-0 items-center gap-1 text-[10.5px] text-gray-400">
          <RefreshCw className="h-3 w-3" /> Refresh
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          <Users className="h-2.5 w-2.5" /> {leaders} managers
        </span>
        <span className="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[10px] text-gray-600">
          {active} active ({w.engagers}%)
        </span>
        <span className="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[10px] text-gray-600">
          Min group: 5
        </span>
        <span className="ml-auto text-[10px] text-gray-400">Based on ManagerTrends, computed nightly</span>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
        <Shield className="mt-0.5 h-3 w-3 flex-shrink-0 text-emerald-600" />
        <p className="text-[10.5px] leading-relaxed text-emerald-700">
          Groups below 5 managers are suppressed to prevent identification. Individual check-in content,
          confidence history and reflections are always private.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className={TILE}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-gray-500">
              {card.label}
            </p>
            <p className="mt-1 text-xl font-bold leading-none text-gray-900 tabular-nums">{card.value}</p>
            <p className="mt-1 text-[10.5px] leading-snug text-gray-500">{card.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
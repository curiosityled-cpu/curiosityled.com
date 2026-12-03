import React from "react";
import { AlertTriangle, Database, Info, Layers, Shield, TrendingDown, TrendingUp } from "lucide-react";

const healthNote = (v) =>
  v >= 80
    ? "Strong — above benchmark"
    : v >= 65
    ? "Building — targeted coaching recommended"
    : "Needs attention — review urgently";

const riskNote = (n) =>
  n > 3
    ? `${n} require immediate manager review`
    : n > 0
    ? `${n} requires manager review this cycle`
    : "All leaders above performance threshold";

const coverageNote = (pct, ready) =>
  pct >= 40
    ? `${ready} ready now, ${Math.max(1, ready - 1)} ready soon`
    : pct >= 20
    ? "Coverage building — accelerate ready-soon cohort"
    : "Thin bench — prioritise succession slate review";

const confidenceNote = (signals) =>
  signals >= 5
    ? "Full platform signals connected"
    : signals >= 4
    ? `Platform-native only — ${5 - signals} signal not connected`
    : "Limited data — connect HRIS and engagement for full picture";

const TONES = {
  indigo: { chip: "bg-indigo-50 text-indigo-600", value: "text-indigo-700" },
  red: { chip: "bg-red-50 text-red-600", value: "text-red-700" },
  purple: { chip: "bg-purple-50 text-purple-600", value: "text-purple-700" },
  slate: { chip: "bg-slate-100 text-slate-500", value: "text-slate-600" },
};

function PulseCard({ icon: Icon, tone, value, label, note, sub, trend }) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : null;
  const styles = TONES[tone];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full ${styles.chip}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        {TrendIcon && (
          <TrendIcon className={`h-3.5 w-3.5 ${trend === "up" ? "text-emerald-600" : "text-red-500"}`} />
        )}
      </div>
      <p className={`text-2xl font-bold leading-none ${styles.value}`}>{value}</p>
      <p className="mt-1 text-[11.5px] font-semibold text-gray-800">{label}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-gray-600">{note}</p>
      <p className="mt-1 text-[10.5px] leading-snug text-gray-400">{sub}</p>
      <p className="mt-1.5 flex items-center gap-1 text-[10px] text-gray-400">
        <Info className="h-2.5 w-2.5" /> How measured
      </p>
    </div>
  );
}

export default function HubPulseCards({ data }) {
  const { health, atRisk, coverage, signals, leaders } = data;
  const readyNow = Math.max(1, Math.round(coverage / 12));

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <PulseCard
        icon={Shield}
        tone="indigo"
        value={`${health}%`}
        label="Leadership Health"
        note={healthNote(health)}
        sub="Manager Effectiveness Index"
        trend={health >= 65 ? "up" : "down"}
      />
      <PulseCard
        icon={AlertTriangle}
        tone="red"
        value={String(atRisk)}
        label="Immediate Risk"
        note={riskNote(atRisk)}
        sub="leaders requiring review this cycle"
        trend={atRisk === 0 ? "up" : "down"}
      />
      <PulseCard
        icon={Layers}
        tone="purple"
        value={`${coverage}%`}
        label="Succession Coverage"
        note={coverageNote(coverage, readyNow)}
        sub={`weighted bench score · ${leaders} assessed leaders`}
        trend={coverage >= 30 ? "up" : "down"}
      />
      <PulseCard
        icon={Database}
        tone="slate"
        value={`${signals * 20}%`}
        label="Data Confidence"
        note={confidenceNote(signals)}
        sub={`${signals} of 5 signals active`}
      />
    </div>
  );
}
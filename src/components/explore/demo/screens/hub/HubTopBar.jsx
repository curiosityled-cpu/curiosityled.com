import React, { useState } from "react";
import { Clock, Database, RefreshCw } from "lucide-react";

/**
 * The hub's context bar: the five filters, the data-confidence badge, the last
 * refresh and the refresh control — the same strip the live page keeps pinned.
 */

const FILTERS = [
  {
    key: "timeframe",
    label: "Time period",
    options: [
      ["all", "All Time"],
      ["3months", "Last 3 Months"],
      ["6months", "Last 6 Months"],
      ["12months", "Last 12 Months"],
    ],
  },
  {
    key: "division",
    label: "Division",
    options: [
      ["all", "All Divisions"],
      ["operations", "Operations"],
      ["sales", "Sales"],
      ["technology", "Technology"],
      ["finance", "Finance"],
      ["hr", "HR"],
    ],
  },
  {
    key: "level",
    label: "Leadership level",
    options: [
      ["all", "All Levels"],
      ["manager", "Managers"],
      ["director", "Directors"],
      ["vp", "VPs"],
      ["c-suite", "C-Suite"],
    ],
  },
  {
    key: "tenure",
    label: "Tenure",
    options: [
      ["all", "All Tenure"],
      ["under1", "Under 1 Year"],
      ["1-2", "1–2 Years"],
      ["3-5", "3–5 Years"],
      ["6-10", "6–10 Years"],
    ],
  },
  {
    key: "riskProfile",
    label: "Risk profile",
    options: [
      ["all", "All Risk Profiles"],
      ["at_risk", "At-Risk Only"],
      ["high_potential", "High-Potential Only"],
    ],
  },
];

export default function HubTopBar({ confidence, onRefresh }) {
  const [filters, setFilters] = useState({
    timeframe: "all",
    division: "all",
    level: "all",
    tenure: "all",
    riskProfile: "all",
  });
  const [refreshing, setRefreshing] = useState(false);
  const [at, setAt] = useState("10:26 PM");

  const badge =
    confidence >= 80
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : confidence >= 50
      ? "bg-amber-100 text-amber-700 border-amber-200"
      : "bg-red-100 text-red-700 border-red-200";
  const label =
    confidence >= 80 ? "Decision-ready" : confidence >= 50 ? "Directional only" : "Partial data";

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setAt(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
      onRefresh?.();
    }, 600);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        {FILTERS.map((filter) => (
          <select
            key={filter.key}
            aria-label={filter.label}
            value={filters[filter.key]}
            onChange={(e) => setFilters((prev) => ({ ...prev, [filter.key]: e.target.value }))}
            className="h-8 w-36 rounded-md border border-gray-200 bg-gray-50 px-2 text-xs text-gray-700 outline-none"
          >
            {filter.options.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        ))}

        <div className="flex-1" />

        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge}`}
        >
          <Database className="h-3 w-3" />
          {label} · {confidence}%
        </span>

        <span className="flex items-center gap-1 text-[11px] text-gray-400">
          <Clock className="h-3 w-3" />
          {at}
        </span>

        <button
          type="button"
          onClick={refresh}
          className="flex items-center gap-1 text-[11px] text-gray-500 transition-colors hover:text-gray-700"
        >
          <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>
    </div>
  );
}
import React from "react";
import { ChevronDown, Clock, FileText, RefreshCw, Settings } from "lucide-react";

const FILTERS = ["All Time", "All Divisions", "All Levels", "All Tenure", "All Risk Profiles"];

/** The hub's own header: title, its three page actions, and the filter strip. */
export default function HubHeader({ signals }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-gray-900">
            Leadership Intelligence Hub
          </h1>
          <p className="mt-1 text-[13px] text-gray-600">Analytics and strategic insights</p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          {[RefreshCw, FileText, Settings].map((Icon, i) => (
            <span
              key={i}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500"
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => (
          <span
            key={filter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-gray-600"
          >
            {filter}
            <ChevronDown className="h-3 w-3 text-gray-400" />
          </span>
        ))}
        <span className="ml-auto inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold text-amber-700">
          Partial data · {signals} of 5 signals
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px] text-gray-400">
          <Clock className="h-3 w-3" /> 10:26 PM
        </span>
      </div>
    </div>
  );
}
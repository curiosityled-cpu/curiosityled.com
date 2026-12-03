import React from "react";
import {
  DoorOpen,
  MoveRight,
  Repeat2,
  RotateCcw,
  Sparkles,
  Telescope,
  TrendingUp,
  UserPlus,
} from "lucide-react";

const STAGES = [
  { id: "attraction", label: "Attract & Hire", description: "Pipeline & leadership signals", icon: Telescope, supported: false },
  { id: "onboarding", label: "Onboarding", description: "90-day integration", icon: UserPlus, supported: false },
  { id: "development", label: "Develop", description: "Coaching & capability", icon: Sparkles, supported: true },
  { id: "performance", label: "Perform", description: "Goals & effectiveness", icon: TrendingUp, supported: true },
  { id: "transition", label: "Mobility & Succession", description: "Readiness decisions", icon: Repeat2, supported: false },
  { id: "retention", label: "Retain", description: "Flight risk & loyalty", icon: MoveRight, supported: false },
  { id: "separation", label: "Separation", description: "Exit & continuity", icon: DoorOpen, supported: false },
];

/** Clicking a stage re-prioritises the whole hub — the demo's one live filter. */
export default function HubLifecycleBar({ stage, onStage }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-5 py-3">
        <h3 className="text-[12.5px] font-semibold text-gray-900">Leadership Lifecycle</h3>
        <p className="mt-0.5 text-[11px] text-gray-500">
          Select a stage to re-prioritise the intelligence view.{" "}
          <span className="text-gray-400">Executive Pulse stays fixed.</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 px-4 py-3.5 md:grid-cols-4">
        {STAGES.map((item) => {
          const Icon = item.icon;
          const active = stage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onStage(active ? "all" : item.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left transition-all ${
                active
                  ? "border-[#0202ff] bg-blue-50 shadow-sm"
                  : "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-white"
              }`}
            >
              <span
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                  active ? "bg-[#0202ff] text-white" : "border border-gray-200 bg-white text-gray-500"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-[11.5px] font-semibold leading-tight ${
                    active ? "text-[#0202ff]" : "text-gray-800"
                  }`}
                >
                  {item.label}
                </span>
                <span className="mt-0.5 block truncate text-[10px] leading-tight text-gray-400">
                  {item.description}
                </span>
              </span>
              {item.supported && !active && (
                <span className="flex-shrink-0 text-[10px] font-bold text-emerald-600">✓</span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onStage("all")}
          className={`flex w-full items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left transition-all ${
            stage === "all"
              ? "border-[#0202ff] bg-blue-50 shadow-sm"
              : "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-white"
          }`}
        >
          <span
            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
              stage === "all" ? "bg-[#0202ff] text-white" : "border border-gray-200 bg-white text-gray-500"
            }`}
          >
            <RotateCcw className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={`block truncate text-[11.5px] font-semibold leading-tight ${
                stage === "all" ? "text-[#0202ff]" : "text-gray-800"
              }`}
            >
              View All Stages
            </span>
            <span className="mt-0.5 block truncate text-[10px] leading-tight text-gray-400">
              Whole organisation
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
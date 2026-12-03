import React from "react";
import {
  DoorOpen,
  MoveRight,
  Repeat2,
  Sparkles,
  Telescope,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";
import { STAGES } from "./hubData";

/**
 * The Leadership Lifecycle strip, copied from the live page: pick a stage and
 * the whole hub re-prioritises around it. The last card clears the filter and
 * is the control the walkthrough asks the visitor to press.
 */

const STAGE_STYLE = {
  attraction: { icon: Telescope, active: "bg-gradient-to-br from-violet-500 to-purple-600 ring-violet-300" },
  onboarding: { icon: UserPlus, active: "bg-gradient-to-br from-blue-500 to-indigo-600 ring-blue-300" },
  development: { icon: Sparkles, active: "bg-gradient-to-br from-emerald-500 to-teal-600 ring-emerald-300" },
  performance: { icon: TrendingUp, active: "bg-gradient-to-br from-amber-500 to-orange-600 ring-amber-300" },
  transition: { icon: Repeat2, active: "bg-gradient-to-br from-purple-500 to-indigo-600 ring-purple-300" },
  retention: { icon: MoveRight, active: "bg-gradient-to-br from-rose-500 to-pink-600 ring-rose-300" },
  separation: { icon: DoorOpen, active: "bg-gradient-to-br from-slate-500 to-gray-600 ring-slate-300" },
};

const LENSES = [
  { id: "enterprise", label: "Enterprise" },
  { id: "talent", label: "Talent" },
  { id: "workforce", label: "Workforce" },
];

export default function HubLifecycle({
  stage,
  onStage,
  lens,
  onLens,
  activeAction,
  onAction,
  onInert,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Leadership Lifecycle</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Select a stage to re-prioritise the intelligence view.{" "}
            <span className="text-gray-400">Executive Pulse stays fixed.</span>
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
          {LENSES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLens(item.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                lens === item.id
                  ? "bg-[#5d5fef] text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 px-5 py-4 md:grid-cols-4">
        {STAGES.map((item) => {
          const style = STAGE_STYLE[item.id];
          const Icon = style.icon;
          const isActive = stage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onStage(isActive ? "all" : item.id)}
              className={`flex w-full items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-left transition-all ${
                isActive
                  ? `border-transparent text-white shadow-md ring-2 ring-offset-1 ${style.active}`
                  : "border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-white"
              }`}
            >
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                  isActive ? "bg-white/20" : "border border-gray-200 bg-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-gray-500"}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`truncate text-xs font-semibold leading-tight ${
                    isActive ? "text-white" : "text-gray-800"
                  }`}
                >
                  {item.label}
                </div>
                <div
                  className={`mt-0.5 truncate text-[10px] leading-tight ${
                    isActive ? "text-white/80" : "text-gray-400"
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}

        <DemoControl
          id="open-org-insights"
          activeAction={activeAction}
          onAction={onAction}
          onInert={onInert}
          className={`flex w-full items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-left ${
            stage === "all"
              ? "border-gray-300 bg-white text-gray-700"
              : "border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-white"
          }`}
        >
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white">
            <span className="text-xs font-bold text-gray-500">↺</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold leading-tight text-gray-800">
              View All Stages
            </div>
          </div>
        </DemoControl>
      </div>
    </div>
  );
}
import React from "react";
import { PHASES } from "@/lib/firstYearJourneys";
import { cn } from "@/lib/utils";

export default function PhaseRail({ value, onChange }) {
  return (
    <div className="mt-10 overflow-x-auto pb-1">
      <div className="flex min-w-max gap-2 md:min-w-0 md:grid md:grid-cols-6">
        {PHASES.map((phase, index) => {
          const active = index === value;
          const done = index < value;
          return (
            <button
              key={phase.key}
              type="button"
              onClick={() => onChange(index)}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex flex-col items-start gap-1 rounded-xl border px-3.5 py-3 text-left transition-all",
                active
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-[0.12em]",
                  active ? "text-white/60" : done ? "text-[#0202ff]" : "text-stone-400"
                )}
              >
                {phase.range}
              </span>
              <span className="text-[13.5px] font-bold leading-tight">{phase.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
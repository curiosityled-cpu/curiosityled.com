import React from "react";
import { LayoutGrid } from "lucide-react";
import { DEMO_PRESETS } from "@/lib/demoFeatures";

/**
 * Which cards this tenant shows during a walkthrough.
 *
 * A demonstration usually tells one story at a time. The preset is stored on
 * the tenant so the app itself changes shape, not just this console.
 */
export default function DemoPresetPicker({ value, onChange, disabled }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <LayoutGrid className="h-3.5 w-3.5" />
        Card configuration
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DEMO_PRESETS.map((preset) => {
          const active = preset.key === value;
          return (
            <button
              key={preset.key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset.key)}
              className={`rounded-lg border p-3 text-left transition-colors disabled:opacity-60 ${
                active
                  ? "border-[#0202ff] bg-[#0202ff]/5"
                  : "border-border bg-card hover:bg-muted/40"
              }`}
            >
              <p className={`text-sm font-semibold ${active ? "text-[#0202ff]" : "text-foreground"}`}>
                {preset.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{preset.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
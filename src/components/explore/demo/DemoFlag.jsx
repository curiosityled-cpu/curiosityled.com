import React from "react";
import { FlaskConical, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * An inline honesty marker. A step that leans on something partial says so on
 * the screen itself, so a viewer never mistakes the demo for shipped behaviour.
 */
const TONES = {
  pilot: {
    label: "Pilot",
    Icon: FlaskConical,
    className: "border-amber-300 bg-amber-50 text-amber-900",
  },
  not_built: {
    label: "Build needed",
    Icon: Hammer,
    className: "border-slate-300 bg-slate-50 text-slate-700",
  },
};

export default function DemoFlag({ level = "pilot", text, className }) {
  const tone = TONES[level] || TONES.pilot;
  const { Icon } = tone;

  return (
    <div
      className={cn(
        "mt-3 flex items-start gap-2 rounded-xl border px-3 py-2",
        tone.className,
        className
      )}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
      <p className="text-[11.5px] leading-[1.5]">
        <span className="font-bold uppercase tracking-[0.08em]">{tone.label}</span>
        <span className="mx-1.5 opacity-40">·</span>
        {text}
      </p>
    </div>
  );
}
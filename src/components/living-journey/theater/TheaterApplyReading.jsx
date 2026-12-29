import React, { useState } from "react";
import { Check, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";

/** Reading and course activities: the material, then an acknowledgement. */
export default function TheaterApplyReading({ mission }) {
  const [acknowledged, setAcknowledged] = useState(false);
  const content = mission.content || {};
  const bullets = content.bullets || [
    mission.summary,
    "Notice what this changes about the next shift you run.",
    "Write down the one thing you would have done differently last week.",
  ];

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          {mission.kind === "course" ? "Course excerpt" : "Reading"}
        </p>
        <h3 className="mt-1 text-lg font-extrabold tracking-tight">
          {content.heading || mission.title}
        </h3>
      </div>

      <ol className="space-y-2">
        {bullets.map((bullet, i) => (
          <li key={bullet} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#0202ff]/10 text-[10px] font-extrabold text-[#0202ff]">
              {i + 1}
            </span>
            <p className="text-[13px] leading-relaxed">{bullet}</p>
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={() => setAcknowledged((v) => !v)}
        aria-pressed={acknowledged}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl border p-3 text-left text-[13px] font-semibold transition-colors",
          acknowledged
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : "border-border bg-card text-muted-foreground hover:text-foreground"
        )}
      >
        <span
          className={cn(
            "grid h-5 w-5 place-items-center rounded-md border",
            acknowledged ? "border-emerald-500 bg-emerald-500 text-white" : "border-border"
          )}
        >
          {acknowledged && <Check className="h-3 w-3" />}
        </span>
        <ListChecks className="h-4 w-4 shrink-0" />
        I have worked through this in the prototype
      </button>
    </div>
  );
}
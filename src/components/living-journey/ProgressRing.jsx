import React from "react";
import { cn } from "@/lib/utils";

/** One number, read at a glance: journey or chapter progress. */
export default function ProgressRing({ value = 0, size = 84, label, sublabel, className }) {
  const stroke = size >= 72 ? 7 : 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-foreground/10" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke="#0202ff"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 600ms ease" }}
          />
        </svg>
        <span
          className="absolute inset-0 grid place-items-center font-extrabold tabular-nums tracking-tight"
          style={{ fontSize: size >= 72 ? 17 : 13 }}
        >
          {clamped}%
        </span>
      </div>
      {(label || sublabel) && (
        <div className="min-w-0">
          {label && <p className="text-sm font-semibold leading-tight">{label}</p>}
          {sublabel && <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{sublabel}</p>}
        </div>
      )}
    </div>
  );
}
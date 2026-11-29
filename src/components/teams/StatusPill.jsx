import React from "react";
import { cn } from "@/lib/utils";

const TONES = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  blocked: "border-rose-200 bg-rose-50 text-rose-700",
  info: "border-indigo-200 bg-indigo-50 text-indigo-700",
  neutral: "border-gray-200 bg-gray-50 text-gray-600",
};

/**
 * One small status word, the same shape everywhere on the console, so a reader
 * scans a column of pills instead of re-reading sentences.
 */
export default function StatusPill({ tone = "neutral", children, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5",
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
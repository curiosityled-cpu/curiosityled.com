import React from "react";
import { cn } from "@/lib/utils";

const TONES = {
  done: "bg-emerald-50 text-emerald-700 border-emerald-100",
  active: "bg-amber-50 text-amber-700 border-amber-100",
  overdue: "bg-red-50 text-red-700 border-red-100",
};

/** Where a review stands, as a chip small enough for a list row. */
export default function ReviewStatusChip({ status, overdue = false, className }) {
  if (!status) return null;
  const tone = overdue ? "overdue" : status.tone;
  return (
    <span
      className={cn(
        "inline-flex flex-shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
        TONES[tone] || TONES.active,
        className
      )}
    >
      {overdue ? "Overdue" : status.label}
    </span>
  );
}
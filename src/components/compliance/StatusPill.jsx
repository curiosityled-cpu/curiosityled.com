import React from "react";
import { cn } from "@/lib/utils";

const TONES = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  orange: "bg-orange-50 text-orange-700 border-orange-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  gray: "bg-gray-50 text-gray-600 border-gray-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
};

const STATUS_TONES = {
  // implementation
  verified: "emerald",
  operating: "emerald",
  implemented: "blue",
  in_design: "amber",
  not_started: "gray",
  not_applicable: "gray",
  // verification
  owner_confirmed: "blue",
  unverified: "amber",
  auditor_reviewed: "emerald",
  rejected: "rose",
  // policy
  approved: "emerald",
  in_review: "amber",
  draft: "gray",
  retired: "gray",
  completed: "emerald",
  // severity
  critical: "rose",
  high: "orange",
  medium: "amber",
  low: "gray",
  // gap / request
  open: "rose",
  in_progress: "blue",
  blocked: "rose",
  resolved: "emerald",
  accepted: "gray",
  outstanding: "rose",
  provided: "blue",
  // SoA
  applicable: "emerald",
  undetermined: "amber",
};

const LABELS = {
  not_started: "Not started",
  in_design: "In design",
  implemented: "Implemented",
  operating: "Operating",
  verified: "Verified",
  not_applicable: "Not applicable",
  owner_confirmed: "Owner confirmed",
  unverified: "Unverified",
  auditor_reviewed: "Auditor reviewed",
  in_review: "In review",
  in_progress: "In progress",
  completed: "Completed",
};

export default function StatusPill({ value, label, tone, className }) {
  if (!value && !label) return null;
  const resolved = tone || STATUS_TONES[value] || "gray";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap",
        TONES[resolved],
        className
      )}
    >
      {label || LABELS[value] || String(value).replace(/_/g, " ")}
    </span>
  );
}
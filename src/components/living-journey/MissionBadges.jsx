import React from "react";
import { CheckCircle2, Circle, Lock, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";

/** Activity type — the same vocabulary the learner journey already uses. */
export function KindBadge({ kind, className }) {
  const style = stepStyle(kind);
  const Icon = style.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        style.soft,
        className
      )}
    >
      <Icon className="h-2.5 w-2.5" />
      {style.label}
    </span>
  );
}

export function RequiredBadge({ required, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
        required === false
          ? "border-border bg-muted text-muted-foreground"
          : "border-foreground/15 bg-foreground/[0.04] text-foreground/80",
        className
      )}
    >
      {required === false ? "Optional" : "Required"}
    </span>
  );
}

const STATUS = {
  completed: { label: "Complete", className: "border-emerald-300 bg-emerald-50 text-emerald-700", Icon: CheckCircle2 },
  current: { label: "Current", className: "border-[#0202ff]/30 bg-[#0202ff]/10 text-[#0202ff]", Icon: PlayCircle },
  available: { label: "Available", className: "border-sky-200 bg-sky-50 text-sky-700", Icon: Circle },
  locked: { label: "Locked", className: "border-border bg-muted text-muted-foreground", Icon: Lock },
  empty: { label: "No activities", className: "border-amber-200 bg-amber-50 text-amber-700", Icon: Circle },
};

export function StatusBadge({ status, className }) {
  const config = STATUS[status] || STATUS.available;
  const Icon = config.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        config.className,
        className
      )}
    >
      <Icon className="h-2.5 w-2.5" />
      {config.label}
    </span>
  );
}

export function ProgressBar({ value = 0, className, tone = "bg-[#0202ff]" }) {
  return (
    <span className={cn("block h-1.5 w-full overflow-hidden rounded-full bg-foreground/10", className)}>
      <span
        className={cn("block h-full rounded-full transition-[width] duration-500", tone)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </span>
  );
}
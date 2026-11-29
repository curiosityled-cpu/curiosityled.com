import React from "react";
import { Check, Lock } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    n: 1,
    title: "Identity and read-only context",
    body: "Who the Teams account is, and what they may read. Nothing changes yet.",
  },
  {
    n: 2,
    title: "Everyday personal actions",
    body: "Check-ins, learning steps, notifications — each with the person's own permission.",
  },
  {
    n: 3,
    title: "Manager and team actions",
    body: "Anything that touches other people, with explicit confirmation and an audit entry.",
  },
  {
    n: 4,
    title: "Two-way synchronisation",
    body: "Outside systems write in and Curiosity Led writes out, by category, with conflicts surfaced.",
  },
];

export default function RolloutStageCard({ currentStage = 1 }) {
  return (
    <LeadCard>
      <h2 className="text-base font-bold text-[var(--ld-text)]">Rollout</h2>
      <p className="mt-1 text-sm text-[var(--ld-muted)]">
        Stages open one at a time, per organisation. Nothing skips ahead.
      </p>

      <ol className="mt-4 space-y-3">
        {STAGES.map((stage) => {
          const done = stage.n < currentStage;
          const active = stage.n === currentStage;
          return (
            <li key={stage.n} className="flex gap-3">
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border text-[11px] font-bold",
                  done && "border-emerald-200 bg-emerald-50 text-emerald-700",
                  active && "border-[var(--ld-accent)] bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]",
                  !done && !active && "border-[var(--ld-border)] bg-[var(--ld-panel)] text-[var(--ld-muted)]"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : active ? stage.n : <Lock className="h-3 w-3" />}
              </span>
              <div className="min-w-0">
                <p className={cn("text-sm font-semibold", active || done ? "text-[var(--ld-text)]" : "text-[var(--ld-muted)]")}>
                  {stage.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ld-muted)]">{stage.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </LeadCard>
  );
}
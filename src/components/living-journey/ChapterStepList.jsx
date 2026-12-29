import React from "react";
import { Check, Lock, PlayCircle } from "lucide-react";
import { kindMeta, statusMeta } from "@/lib/livingJourney/stepKinds";
import { cn } from "@/lib/utils";

/**
 * The list form of a chapter — the same steps, the same states, in the order the
 * learner meets them. It is always available, and it is what the scene is
 * synchronized with: picking a stop selects the matching row.
 */
export default function ChapterStepList({ steps = [], selectedKey, onSelect, previewOnly = false }) {
  return (
    <ol className="space-y-2">
      {steps.map((step, index) => {
        const key = step.key || `step-${index}`;
        const kind = kindMeta(step.kind);
        const status = statusMeta(step.status);
        const disabled = previewOnly || step.status === "locked";
        const active = selectedKey === key;

        return (
          <li key={key}>
            <button
              type="button"
              onClick={() => onSelect(key)}
              disabled={disabled}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]",
                active
                  ? "border-[#0202ff]/40 bg-[#0202ff]/5"
                  : "border-[var(--pf-soft-border)] bg-[var(--pf-surface)]",
                disabled
                  ? "cursor-not-allowed opacity-70"
                  : "hover:border-[var(--pf-border)] hover:bg-[var(--pf-panel)]"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border",
                  kind.chip
                )}
                aria-hidden="true"
              >
                <kind.Icon className="h-4 w-4" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pf-muted)]">
                    {kind.label}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold",
                      status.chip
                    )}
                  >
                    {step.status === "done" && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                    {step.status === "locked" && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
                    {step.status === "open" && <PlayCircle className="h-2.5 w-2.5" aria-hidden="true" />}
                    {status.label}
                  </span>
                </span>

                <span className="mt-1 block text-[14px] font-bold leading-snug text-[var(--pf-text)]">
                  {step.title}
                </span>

                {step.subtitle && (
                  <span className="mt-0.5 block text-[12px] text-[var(--pf-muted)]">{step.subtitle}</span>
                )}

                {step.status === "locked" && step.lockedReason && (
                  <span className="mt-1 block text-[11.5px] font-medium text-[var(--pf-muted)]">
                    {step.lockedReason}
                  </span>
                )}

                {previewOnly && (
                  <span className="mt-1 block text-[11.5px] font-medium text-[var(--pf-muted)]">
                    Not open yet — this chapter can be looked at, not worked on.
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
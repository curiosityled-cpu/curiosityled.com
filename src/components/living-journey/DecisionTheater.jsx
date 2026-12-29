import React, { useState } from "react";
import { Info, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A decision to rehearse, never a decision to record. The scenario and the
 * consequences come from the chapter's own sample content, so nothing is scored,
 * stored or sent anywhere — the note says so plainly.
 */
export default function DecisionTheater({ theater }) {
  const [chosen, setChosen] = useState(null);
  if (!theater) return null;

  const choice = chosen === null ? null : theater.options[chosen];

  return (
    <section
      aria-labelledby="theater-heading"
      className="rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-5 shadow-sm"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--pf-accent)]">
        Decision Theater
      </p>
      <h2
        id="theater-heading"
        className="mt-1.5 text-[17px] font-extrabold leading-snug tracking-tight text-[var(--pf-text)]"
      >
        {theater.prompt}
      </h2>

      <div className="mt-3 space-y-2" role="group" aria-label="Choose a response">
        {theater.options.map((option, index) => {
          const active = chosen === index;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() => setChosen(index)}
              aria-pressed={active}
              className={cn(
                "flex w-full items-start gap-3 rounded-2xl border p-3 text-left text-[13.5px] font-semibold leading-snug transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]",
                active
                  ? "border-[#0202ff]/45 bg-[#0202ff]/5 text-[var(--pf-text)]"
                  : "border-[var(--pf-soft-border)] bg-[var(--pf-panel)] text-[var(--pf-text)] hover:border-[var(--pf-border)]"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border text-[11px] font-extrabold",
                  active
                    ? "border-[#0202ff] bg-[#0202ff] text-white"
                    : "border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-muted)]"
                )}
                aria-hidden="true"
              >
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {choice && (
        <div className="mt-3 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pf-muted)]">
            What that tends to cost
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--pf-text)]">{choice.consequence}</p>
          <button
            type="button"
            onClick={() => setChosen(null)}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Try another
          </button>
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--pf-muted)]">
        <Info className="mt-0.5 h-3 w-3 flex-shrink-0" aria-hidden="true" />
        {theater.note}
      </p>
    </section>
  );
}
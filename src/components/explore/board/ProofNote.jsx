/**
 * ProofNote — the line under each act that says what the board just saw.
 * Deliberately outside the product surface: a plain narration strip the
 * presenter can read from, not a product panel.
 */
import React from "react";
import { Quote } from "lucide-react";

export default function ProofNote({ children }) {
  return (
    <div className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] px-4 py-3">
      <Quote className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--ld-accent)]" />
      <p className="text-[12.5px] leading-[1.55] text-[var(--ld-muted)]">
        <span className="font-semibold text-[var(--ld-text)]">What this proves: </span>
        {children}
      </p>
    </div>
  );
}
import React from "react";
import { Eye, Sparkles } from "lucide-react";

/**
 * Shown when the preview has not been switched on. Nothing in the app changes
 * until someone chooses it, so this is the door rather than a redirect.
 */
export default function PreviewClosed({ onEnable }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-7 shadow-sm">
        <Eye className="mx-auto mb-3 h-9 w-9 text-[var(--pf-muted)]/50" aria-hidden="true" />
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--pf-text)]">
          The new journey experience
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-[var(--pf-muted)]">
          A preview of the chapter-based journey, built with sample data. Nothing here is saved, no
          progress is recorded, and your real journeys are untouched.
        </p>
        <button
          type="button"
          onClick={onEnable}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0202ff] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#0101dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Open the preview
        </button>
      </div>
    </div>
  );
}
import React from "react";
import { ArrowRight, Repeat2, LayoutGrid } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

/**
 * The end of a run. It says what the visitor just did, in the app's own terms,
 * and offers the two things they are most likely to want next.
 */
export default function DemoOutcome({ outcome, mode, onRestart, onAnother, onMode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <LeadCard className="w-full max-w-2xl p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          Outcome reached
        </p>
        <h1 className="mt-1.5 text-[26px] font-bold leading-tight text-foreground">
          {outcome.title}
        </h1>
        <p className="mt-2 text-[13.5px] leading-[1.6] text-muted-foreground">{outcome.blurb}</p>

        <div className="mt-5 rounded-xl border border-border bg-muted/40 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            What you just did
          </p>
          <p className="mt-1 text-[12.5px] leading-[1.55] text-foreground">
            You moved from a check-in to a decision in {outcome.steps.length} steps — the same
            screens, in the same order, as the working product. The data was illustrative; nothing
            here touches a real organisation.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
          >
            <Repeat2 className="h-3.5 w-3.5" />
            Run this again
          </button>
          <button
            type="button"
            onClick={onAnother}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            Try another use case
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onMode}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Switch mode
          </button>
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground">You tried this as: {mode?.label}</p>
      </LeadCard>
    </div>
  );
}
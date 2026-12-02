import React from "react";
import { ArrowLeft, ArrowRight, Layers } from "lucide-react";
import { OUTCOMES } from "@/lib/exploreDemo/outcomes";

export default function OutcomePicker({ mode, onPick, onBack }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Change mode
        </button>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          <Layers className="h-3 w-3" />
          {mode?.label}
        </span>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <h1 className="max-w-xl text-[28px] font-bold leading-[1.15] tracking-tight text-foreground sm:text-[34px]">
          What do you want to see happen?
        </h1>
        <p className="mt-2 max-w-lg text-[13.5px] leading-[1.6] text-muted-foreground">
          Each one is a real outcome with the steps that reach it. Pick the one closest to your
          problem.
        </p>

        <div className="mt-7 space-y-3">
          {OUTCOMES.map((outcome) => (
            <button
              key={outcome.id}
              type="button"
              onClick={() => onPick(outcome.id)}
              className="group flex w-full items-start gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-all hover:border-[#0202ff]/40 hover:shadow-md"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {outcome.persona}
                </p>
                <p className="mt-1 text-[16.5px] font-bold leading-snug text-foreground">
                  {outcome.title}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-[1.55] text-muted-foreground">
                  {outcome.blurb}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {outcome.steps.length} steps · about {outcome.steps.length * 15} seconds
                </p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-[#0202ff]" />
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
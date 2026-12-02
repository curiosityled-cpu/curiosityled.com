import React from "react";
import { ArrowRight, Play } from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The chapter card between acts.
 *
 * A storyline needs a breath between use cases, or the visitor loses the thread
 * and the next act reads as a new product. This says where they are, who they
 * are about to follow, and what changes — then hands them the one control to
 * continue.
 */
export default function ActTransition({ step, activeAction, onAction, onInert }) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0202ff] text-[10px] font-bold text-white">
            {step.actIndex + 1}
          </span>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
            Act {step.actIndex + 1}
          </p>
          <span className="h-px flex-1 bg-[var(--ld-border)]" />
        </div>

        <h1 className="mt-4 text-[30px] font-extrabold leading-[1.1] tracking-tight text-[var(--ld-text)] sm:text-[38px]">
          {step.actTitle}
        </h1>
        <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--ld-muted)]">
          {step.actPersona}
        </p>
        <p className="mt-4 max-w-xl text-[14.5px] leading-[1.6] text-[var(--ld-text)]">
          {step.actBlurb}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <DemoControl
            id="begin-act"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0101dd]"
          >
            <Play className="h-3.5 w-3.5" />
            Begin act {step.actIndex + 1}
            <ArrowRight className="h-3.5 w-3.5" />
          </DemoControl>
          <span className="text-[11.5px] text-[var(--ld-muted)]">
            Same storyline · the act before it stays on the record
          </span>
        </div>
      </div>
    </div>
  );
}
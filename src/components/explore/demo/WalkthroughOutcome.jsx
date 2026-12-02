import React from "react";
import { LayoutGrid, Repeat2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoFlag from "@/components/explore/demo/DemoFlag";

/**
 * The end of the run: what the visitor just walked, which acts it covered, and
 * the two things they are most likely to want next.
 */
export default function WalkthroughOutcome({ prototype, steps = [], onRestart, onPrototype }) {
  const acts = [];
  steps.forEach((step) => {
    if (step.actTitle && !acts.some((a) => a.title === step.actTitle)) {
      acts.push({ title: step.actTitle, act: step.act });
    }
  });

  const covered = [...new Set(steps.map((step) => step.beat || step.feature).filter(Boolean))];
  const flags = steps.filter((step) => step.flag);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <LeadCard className="w-full max-w-2xl p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          Storyline complete · {prototype?.label}
        </p>
        <h1 className="mt-1.5 text-[26px] font-bold leading-tight text-foreground">
          Four acts, one thread
        </h1>
        <p className="mt-2 text-[13.5px] leading-[1.6] text-muted-foreground">
          A shift check-in became a conversation, the conversation became a record, and the record
          became the numbers a director takes to the board. Nothing had to be re-entered between
          them.
        </p>

        <div className="mt-4 space-y-1.5">
          {acts.map((act, i) => (
            <div
              key={act.title}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/30 px-3 py-2"
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[10px] font-bold text-white">
                {i + 1}
              </span>
              <p className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-foreground">
                {act.title}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {covered.map((item) => (
            <span
              key={item}
              className="rounded-full bg-muted px-2.5 py-1 text-[10.5px] font-semibold text-muted-foreground"
            >
              {item}
            </span>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-border bg-muted/40 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            What you just did
          </p>
          <p className="mt-1 text-[12.5px] leading-[1.55] text-foreground">
            You moved through {steps.length} screens of the working product, in the order a real
            person would meet them. The data was illustrative; nothing here reads or changes a real
            organisation.
          </p>
        </div>

        {prototype?.id === "lifecycle" && (
          <DemoFlag
            level="not_built"
            text="There is no single lifecycle record that stitches check-ins, reviews and learning together. Today each of those is its own screen."
          />
        )}

        {flags.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              Flagged to build
            </p>
            <ul className="mt-1.5 space-y-1">
              {flags.map((step, i) => (
                <li key={i} className="text-[11.5px] leading-[1.5] text-amber-900">
                  <span className="font-semibold">{step.beat || step.feature}:</span> {step.flag.text}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
          >
            <Repeat2 className="h-3.5 w-3.5" />
            Walk it again
          </button>
          <button
            type="button"
            onClick={onPrototype}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Switch prototype
          </button>
        </div>
      </LeadCard>
    </div>
  );
}
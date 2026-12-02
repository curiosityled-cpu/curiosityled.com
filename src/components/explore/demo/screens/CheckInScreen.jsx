import React from "react";
import { Check, ArrowRight, Sun, ShieldCheck } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";

const MEASURES = [
  { label: "Steadiness", question: "How steady does the shift feel?", value: 3 },
  { label: "Load", question: "How heavy is the load today?", value: 4 },
  { label: "Clarity", question: "Do you know what good looks like today?", value: 3 },
];

const BLOCKERS = ["Two pickers short", "Delayed inbound load", "System slowness"];

export default function CheckInScreen({ step, activeAction, onAction, onInert }) {
  const done = step?.variant === "done";

  if (done) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <LeadCard className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600">
            <Check className="h-6 w-6" />
          </div>
          <p className="mt-3 text-[17px] font-bold text-foreground">Check-in submitted</p>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-muted-foreground">
            Tuesday 2 December · 05:52 · Warehouse B morning shift
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-border p-3 text-left">
            {MEASURES.map((m) => (
              <div key={m.label}>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {m.label}
                </p>
                <p className="mt-0.5 text-[15px] font-bold text-foreground">{m.value}/5</p>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-left">
            <p className="text-[11px] font-semibold text-amber-700">
              Flagged for your manager: two pickers short
            </p>
          </div>

          <div className="mt-4 flex justify-center">
            <DemoControl
              id="see-team"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
            >
              See the team view
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          Your answers are visible to you and your manager. The site roll-up is anonymised.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <LeadCard>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
            <Sun className="h-3.5 w-3.5" />
          </span>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Morning check-in
          </p>
          <span className="ml-auto text-[11px] text-muted-foreground">1 of 2</span>
        </div>

        <div className="mt-4 space-y-4">
          {MEASURES.map((m) => (
            <div key={m.label}>
              <div className="flex items-baseline justify-between">
                <p className="text-[13px] font-semibold text-foreground">{m.question}</p>
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {m.label}
                </span>
              </div>
              <div className="mt-2 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={`h-8 flex-1 rounded-lg border text-center text-[12px] font-semibold leading-8 ${
                      n === m.value
                        ? "border-[#0202ff] bg-[#0202ff]/10 text-[#0202ff]"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          ))}

          <div>
            <p className="text-[13px] font-semibold text-foreground">
              What might get in the way today?
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BLOCKERS.map((b, i) => (
                <span
                  key={b}
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] ${
                    i === 0
                      ? "border-[#0202ff] bg-[#0202ff]/10 font-semibold text-[#0202ff]"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <span className="text-[11px] text-muted-foreground">Takes about 40 seconds</span>
          <DemoControl
            id="submit-checkin"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
          >
            Submit check-in
            <ArrowRight className="h-3.5 w-3.5" />
          </DemoControl>
        </div>
      </LeadCard>
    </div>
  );
}
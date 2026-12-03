import React from "react";
import { ArrowLeft, ArrowUpRight, CalendarCheck, Repeat2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

const BOOKING_URL = "https://cal.com/curiosityled/bookdemo";

/**
 * The last page of the run: the invitation.
 *
 * The walkthrough used illustrative data, so the close is deliberately the one
 * place that asks for a real next step — a 30-minute demo on the visitor's own
 * roles, reporting lines and check-ins.
 */

const WHAT_HAPPENS = [
  "We map the roles and titles you actually have to the check-in each one would get.",
  "You see the manager view with your own reporting lines, not a sample org.",
  "You leave with a 90-day plan and a price, not a proposal to review.",
];

export default function WalkthroughOutcome({ steps = [], onRestart, onExit }) {
  const acts = [];
  steps.forEach((step) => {
    if (step.actTitle && !acts.some((a) => a.title === step.actTitle)) {
      acts.push(step.actTitle);
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <LeadCard className="w-full max-w-2xl p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          End of the walkthrough
        </p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight text-foreground sm:text-[32px]">
          See it with your own team
        </h1>
        <p className="mt-2 text-[13.5px] leading-[1.6] text-muted-foreground">
          Everything you just walked used illustrative data. The demo uses yours: the roles you
          actually have, the check-ins your floor already sends, and the questions your managers
          keep asking.
        </p>

        <div className="mt-4 space-y-1.5">
          {WHAT_HAPPENS.map((line) => (
            <div key={line} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-[#0202ff]" />
              <p className="text-[12.5px] leading-[1.55] text-foreground">{line}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            Schedule a demo
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <Repeat2 className="h-3.5 w-3.5" />
            Walk it again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to the site
          </button>
        </div>

        {acts.length > 0 && (
          <div className="mt-6 border-t border-border pt-3">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-muted-foreground">
              You just walked
            </p>
            <p className="mt-1 text-[11.5px] leading-[1.6] text-muted-foreground">
              {acts.join(" → ")}
            </p>
          </div>
        )}
      </LeadCard>
    </div>
  );
}
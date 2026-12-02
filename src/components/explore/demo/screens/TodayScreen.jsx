import React from "react";
import { Clock3, Sun, Target, ArrowRight, Sparkles } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";
import { DEMO_HERO } from "@/components/explore/demo/demoBrand";

const BIG3 = [
  { title: "Clear the delayed loads before 11:00", tag: "Warehouse B" },
  { title: "Walk the floor with the new shift lead", tag: "People" },
  { title: "Send the pick-rate fix to ops", tag: "Carried over" },
];

export default function TodayScreen({ step, activeAction, onAction, onInert }) {
  const oneOnOne = step?.variant === "one-on-one";

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-2xl bg-slate-900"
        style={{ backgroundImage: `url(${DEMO_HERO})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="bg-black/45 px-5 py-6 sm:px-7">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/70">
            Lead · Today
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight text-white sm:text-[30px]">
            Good morning, Dana
          </h1>
          <p className="mt-1 text-[12.5px] text-white/80">
            Tuesday 2 December · Warehouse B · Shift starts 06:00
          </p>
        </div>
      </div>

      {oneOnOne && (
        <LeadCard className="border-l-4 border-l-[#0202ff]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                1:1 today · 15 minutes
              </p>
              <p className="mt-1 text-[15px] font-bold text-foreground">Marcus Bell</p>
              <p className="mt-1 text-[12.5px] leading-[1.5] text-muted-foreground">
                Brief attached: load high four days running. Three openings, taken from his own
                check-in notes.
              </p>
            </div>
            <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
          </div>
          <div className="mt-3 flex justify-end">
            <DemoControl
              id="finish"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-muted"
            >
              Open the follow-up note
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <LeadCard>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
              <Sun className="h-3.5 w-3.5" />
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Morning check-in
            </p>
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock3 className="h-3 w-3" /> 40 seconds
            </span>
          </div>
          <p className="mt-2.5 text-[15px] font-bold leading-snug text-foreground">
            How is the shift starting?
          </p>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-muted-foreground">
            Three quick ratings, so a hard morning is visible before it becomes a hard week.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <DemoControl
              id="start-checkin"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Start morning check-in
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
            <span className="text-[11px] text-muted-foreground">Also in Teams and email</span>
          </div>
        </LeadCard>

        <LeadCard>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Target className="h-3.5 w-3.5" />
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Your Big 3
            </p>
          </div>
          <ul className="mt-2.5 space-y-2.5">
            {BIG3.map((item, i) => (
              <li key={item.title} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border border-border text-[10px] font-bold text-muted-foreground">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium leading-snug text-foreground">
                    {item.title}
                  </p>
                  <p className="text-[10.5px] text-muted-foreground">{item.tag}</p>
                </div>
              </li>
            ))}
          </ul>
        </LeadCard>
      </div>
    </div>
  );
}
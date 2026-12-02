import React from "react";
import { ArrowRight, Check, Lock, Play, Sparkles, GraduationCap, Clock3 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";

const MODULES = [
  { title: "Your first shift", state: "done", mins: 6 },
  { title: "Reading the pick sheet", state: "done", mins: 8 },
  { title: "When a load is late", state: "active", mins: 7 },
  { title: "Escalating without blame", state: "locked", mins: 9 },
  { title: "Week one knowledge check", state: "locked", mins: 5 },
];

function Shell({ eyebrow, title, sub, children }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-foreground">{title}</h1>
        {sub && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export default function DevelopScreen({ step, activeAction, onAction, onInert }) {
  const variant = step?.variant;

  if (variant === "lesson") {
    return (
      <Shell
        eyebrow="Develop · Module 3 of 5"
        title="When a load is late"
        sub="Seven minutes · written for the floor, not for a classroom"
      >
        <LeadCard>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" /> 7 min · 4 questions
          </div>
          <p className="mt-3 text-[13px] font-semibold text-foreground">What good looks like</p>
          <ul className="mt-2 space-y-2">
            {[
              "Log the delay against the load, not against the driver.",
              "Tell the pick line before 09:00, so the run order can change.",
              "Escalate only if the delay pushes past the cut-off.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                <span className="text-[12.5px] leading-[1.5] text-foreground">{line}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-lg bg-muted px-3 py-2">
            <p className="text-[11.5px] leading-[1.5] text-muted-foreground">
              A load is two hours late and the pick line has not been told. What do you do first?
            </p>
          </div>
          <div className="mt-3 flex justify-end">
            <DemoControl
              id="check"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Take the knowledge check
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>
      </Shell>
    );
  }

  if (variant === "practice") {
    return (
      <Shell
        eyebrow="Develop · Practice"
        title="Rehearse the conversation first"
        sub="Five minutes with Atreus, before the real one on the floor"
      >
        <LeadCard>
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[12px] font-bold text-white">
              A
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-foreground">Atreus</p>
              <p className="mt-1 text-[12.5px] leading-[1.55] text-foreground">
                “The driver is defensive and the line is waiting. You have thirty seconds. What is
                your first sentence?”
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff]/10 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#0202ff]">
              <Play className="h-3 w-3" /> Start practice
            </span>
            <span className="text-[11px] text-muted-foreground">
              Scored on clarity, not on being agreeable
            </span>
          </div>
          <div className="mt-3 flex justify-end border-t border-border pt-3">
            <DemoControl
              id="finish"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-muted"
            >
              See the manager's view
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>
      </Shell>
    );
  }

  return (
    <Shell
      eyebrow="Develop · Ruby Adams"
      title="Week one, in order"
      sub="A journey, not a folder of links. One thing to do today."
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <LeadCard padded={false} className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
            <GraduationCap className="h-4 w-4 text-[#0202ff]" />
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Warehouse associate · induction
            </p>
            <span className="ml-auto text-[11px] text-muted-foreground">2 of 5</span>
          </div>
          <ul className="divide-y divide-border">
            {MODULES.map((m) => (
              <li key={m.title} className="flex items-center gap-2.5 px-4 py-2.5">
                <span
                  className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ${
                    m.state === "done"
                      ? "bg-emerald-500/15 text-emerald-600"
                      : m.state === "active"
                        ? "bg-[#0202ff]/10 text-[#0202ff]"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {m.state === "done" ? (
                    <Check className="h-3 w-3" />
                  ) : m.state === "active" ? (
                    <Play className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate text-[12.5px] ${
                    m.state === "active"
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {m.title}
                </span>
                <span className="text-[10.5px] text-muted-foreground">{m.mins} min</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end border-t border-border px-4 py-2.5">
            <DemoControl
              id="open-journey"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0101dd]"
            >
              Open week one
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </LeadCard>

        <div className="space-y-4">
          <LeadCard>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Today
            </p>
            <p className="mt-1 text-[14px] font-bold text-foreground">Module 3 · 7 minutes</p>
            <p className="mt-1 text-[12px] leading-[1.5] text-muted-foreground">
              When a load is late: what to do before 09:00, and when not to escalate.
            </p>
          </LeadCard>
          <LeadCard className="bg-[#0202ff]/[0.04]">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
              <div>
                <p className="text-[12.5px] font-semibold text-foreground">Practice with Atreus</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-muted-foreground">
                  Rehearse the late-load conversation before you have it for real.
                </p>
              </div>
            </div>
          </LeadCard>
        </div>
      </div>
    </Shell>
  );
}
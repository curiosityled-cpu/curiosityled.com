import React from "react";
import { ArrowRight, Mic, Send, Sparkles } from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

const BUILDS = [
  { label: "Framing the ask", note: "Name the constraint before the ask." },
  { label: "Holding the pause", note: "Three seconds before you fill the silence." },
  { label: "Closing with one commitment", note: "One thing, not five." },
];

export default function PracticeScreen({ activeAction, onAction, onInert }) {
  return (
    <div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--pf-muted)]">
          Practice · Late load conversation
        </p>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--pf-text)]">
          Rehearse the hard part first
        </h1>
        <p className="mt-1 max-w-[620px] text-[13px] leading-[1.55] text-[var(--pf-muted)]">
          Six minutes with Atreus. No audience, and nothing scored is shared with your manager.
        </p>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="flex flex-col rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex items-center gap-2 border-b border-[var(--pf-border)] pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0202ff] text-[11px] font-bold text-white">
              A
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[var(--pf-text)]">Atreus</p>
              <p className="text-[10.5px] text-[var(--pf-muted)]">Practice partner · not recorded</p>
            </div>
            <span className="ml-auto rounded-full bg-[var(--pf-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pf-muted)]">
              1 of 3
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[var(--pf-soft)] px-3.5 py-2.5">
              <p className="text-[12.5px] leading-[1.55] text-[var(--pf-text)]">
                The driver is defensive and the pick line is waiting. You have thirty seconds. What is
                your first sentence?
              </p>
            </div>

            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0202ff] px-3.5 py-2.5">
              <p className="text-[12.5px] leading-[1.55] text-white">
                “The load is two hours out and the line hasn't been told. I need to move the run
                order now, and I need to know when you'll be in.”
              </p>
            </div>

            <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[var(--pf-soft)] px-3.5 py-2.5">
              <p className="text-[12.5px] leading-[1.55] text-[var(--pf-text)]">
                That names the constraint and the ask in one breath. Try the same line with one fewer
                word — “I need to move the run order now” lands harder than “I need to know when
                you'll be in.”
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-[var(--pf-border)] pt-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--pf-border)] text-[var(--pf-muted)]">
              <Mic className="h-4 w-4" />
            </span>
            <div className="flex-1 rounded-full border border-[var(--pf-border)] px-3 py-2 text-[12px] text-[var(--pf-muted)]">
              Say it again, shorter…
            </div>
            <DemoControl
              id="send-reply"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0202ff] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#0101dd]"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </DemoControl>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
              What this builds
            </p>
            <ul className="mt-2 space-y-2.5">
              {BUILDS.map((item) => (
                <li key={item.label} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#0202ff]" />
                  <div>
                    <p className="text-[12.5px] font-semibold text-[var(--pf-text)]">{item.label}</p>
                    <p className="text-[11px] text-[var(--pf-muted)]">{item.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
              <div>
                <p className="text-[12.5px] font-bold text-[var(--pf-text)]">Nothing is stored</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--pf-muted)]">
                  The rehearsal is not written to your record. Only the fact that you practised is.
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-[var(--pf-accent)]">
              Open the full practice studio
              <ArrowRight className="h-3 w-3" />
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
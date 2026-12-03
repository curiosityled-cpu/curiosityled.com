import React from "react";
import { ArrowRight, Briefcase, Building2, Users2 } from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The opening of the storyline: what Curiosity Led is, who it is for, and how it
 * helps the three people who buy it — before a single app screen appears.
 *
 * It sits on the Lead ground but outside the app chrome, because this is the
 * frame, not a page of the product.
 */

const AUDIENCE = [
  { icon: Users2, label: "Managers and supervisors" },
  { icon: Briefcase, label: "HR and L&D" },
  { icon: Building2, label: "BPO and service operations" },
];

const HELP = [
  {
    icon: Users2,
    who: "Managers",
    lines: [
      "A brief and coaching before the 1:1, drawn from what the team already said.",
      "A rehearsal for the hard conversation, before it happens.",
      "Nothing to write up afterwards.",
    ],
  },
  {
    icon: Briefcase,
    who: "HR",
    lines: [
      "Leadership health by stage — never an individual's answers.",
      "Reviews, learning and check-ins already joined up.",
      "A board pack that arrives without anyone rebuilding it.",
    ],
  },
  {
    icon: Building2,
    who: "BPO organizations",
    lines: [
      "Enterprise-wide leadership intelligence",
      "Performance management and succession support",
      "All in one place and delivered right in Teams",
    ],
  },
];

export default function IntroScreen({ step, activeAction, onAction, onInert }) {
  const helps = step?.variant === "helps";

  return (
    <div className="lead-canvas min-h-[calc(100vh-9rem)] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#0202ff]">
          {helps ? "How it helps" : "Curiosity Led · a guided walkthrough"}
        </p>

        <h1 className="mt-3 text-[32px] font-extrabold leading-[1.08] tracking-tight text-[var(--ld-text)] sm:text-[44px]">
          {helps ? (
            <>Three people, one record.</>
          ) : (
            <>
              Grow great managers
              <br className="hidden sm:block" /> in the flow of work.
            </>
          )}
        </h1>

        {!helps ? (
          <>
            <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-[var(--ld-text)]">
              Curiosity Led is one place where a manager's week, their team's check-ins, their
              learning and their reviews all sit on the same record. Nothing is re-entered between
              them, and nothing waits for a course to finish.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {AUDIENCE.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ld-border)] bg-[var(--ld-surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ld-text)]"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--ld-muted)]" />
                  {label}
                </span>
              ))}
            </div>

            <div className="mt-7 max-w-2xl rounded-2xl border border-[var(--ld-border)] bg-[var(--ld-panel)] px-4 py-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ld-muted)]">
                Who signs in
              </p>
              <p className="mt-1 text-[13px] leading-[1.6] text-[var(--ld-text)]">
                Everyone who signs in is a manager. The floor never does — they answer in Teams, or
                from a link on the phone already in their hand.
              </p>
            </div>

            <div className="mt-7">
              <DemoControl
                id="intro-helps"
                activeAction={activeAction}
                onAction={onAction}
                onInert={onInert}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0101dd]"
              >
                Show me how it helps
                <ArrowRight className="h-4 w-4" />
              </DemoControl>
            </div>
          </>
        ) : (
          <>
            <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-[var(--ld-text)]">
              The same week produces three different things, depending on who is looking at it — and
              none of them requires anyone to fill in a second form.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {HELP.map(({ icon: Icon, who, lines }) => (
                <div
                  key={who}
                  className="rounded-2xl border border-[var(--ld-border)] bg-[var(--ld-surface)] p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0202ff]/10">
                      <Icon className="h-3.5 w-3.5 text-[#0202ff]" />
                    </span>
                    <p className="text-[13px] font-bold text-[var(--ld-text)]">{who}</p>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {lines.map((line) => (
                      <li key={line} className="flex gap-1.5">
                        <span className="mt-[6px] h-1 w-1 flex-shrink-0 rounded-full bg-[var(--ld-muted)]" />
                        <p className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{line}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-7">
              <DemoControl
                id="intro-start"
                activeAction={activeAction}
                onAction={onAction}
                onInert={onInert}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0101dd]"
              >
                Start with a new hire
                <ArrowRight className="h-4 w-4" />
              </DemoControl>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
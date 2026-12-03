import React from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * The opening act: what Curiosity Led is, who it is for, and how it helps the
 * three buyers who actually ask. It sits outside the app shell — this is the
 * frame around the product, not a screen inside it.
 */

const SHELL = "flex min-h-[calc(100vh-9rem)] items-center justify-center px-4 py-10 sm:px-8";

function Eyebrow({ children }) {
  return (
    <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#0202ff]">{children}</p>
  );
}

function Headline({ children }) {
  return (
    <h1 className="mt-3 max-w-3xl text-[32px] font-extrabold leading-[1.08] tracking-tight text-[var(--ld-text)] sm:text-[42px]">
      {children}
    </h1>
  );
}

function Lead({ children }) {
  return (
    <p className="mt-4 max-w-2xl text-[15px] leading-[1.6] text-[var(--ld-text)] sm:text-[16.5px]">
      {children}
    </p>
  );
}

function Next({ id, activeAction, onAction, onInert, label }) {
  return (
    <div className="mt-8">
      <DemoControl
        id={id}
        activeAction={activeAction}
        onAction={onAction}
        onInert={onInert}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0101dd]"
      >
        {label}
        <ArrowRight className="h-3.5 w-3.5" />
      </DemoControl>
    </div>
  );
}

/* ── What it is ───────────────────────────────────────────────────────────── */

function What({ activeAction, onAction, onInert }) {
  return (
    <div className={SHELL}>
      <div className="w-full max-w-4xl">
        <Eyebrow>Curiosity Led · in the flow of work</Eyebrow>
        <Headline>Great managers are not hired. They are grown.</Headline>
        <Lead>
          Curiosity Led turns the rhythm a team already has — the check-in before a shift, the 1:1
          that has to happen anyway, the review, the next module — into the small, timely moments
          that change how someone leads.
        </Lead>
        <p className="mt-3 max-w-2xl text-[13.5px] leading-[1.6] text-[var(--ld-muted)]">
          Not another course library. Not another engagement survey. One thread of evidence, from a
          new hire&rsquo;s first week to the board pack.
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Layers,
              title: "One thread",
              body: "The check-in, the 1:1, the review and the next module all read from the same record.",
            },
            {
              icon: ShieldCheck,
              title: "Evidence, not self-report",
              body: "What a manager is told about someone traces back to something they did.",
            },
            {
              icon: Smartphone,
              title: "Nothing to install",
              body: "The floor answers in Teams or from a link. No new system to learn.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[var(--ld-border)] bg-[var(--ld-surface)] px-4 py-3.5"
            >
              <item.icon className="h-4 w-4 text-[#0202ff]" />
              <p className="mt-2 text-[12.5px] font-bold text-[var(--ld-text)]">{item.title}</p>
              <p className="mt-1 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{item.body}</p>
            </div>
          ))}
        </div>

        <Next
          id="intro-who"
          activeAction={activeAction}
          onAction={onAction}
          onInert={onInert}
          label="Who it is for"
        />
      </div>
    </div>
  );
}

/* ── Who it is for ────────────────────────────────────────────────────────── */

const AUDIENCE = [
  {
    icon: Users,
    label: "Managers",
    line: "Every app user in Curiosity Led is a manager.",
    body: "The person with eight to fourteen reports gets the brief, the practice and the follow-up inside the day they are already having — not in a course they have to find time for.",
  },
  {
    icon: Briefcase,
    label: "HR and people leaders",
    line: "One honest picture of leadership health.",
    body: "Risk and readiness by stage across the organisation, without chasing a single spreadsheet or waiting for the next survey window.",
  },
  {
    icon: Building2,
    label: "BPO and operations",
    line: "A floor of 180 people, visible without a login.",
    body: "Role-specific KPIs per title, two wellbeing questions written for that shift, and one record the site manager actually reads.",
  },
];

function Who({ activeAction, onAction, onInert }) {
  return (
    <div className={SHELL}>
      <div className="w-full max-w-4xl">
        <Eyebrow>Who it is for</Eyebrow>
        <Headline>One platform, four very different days.</Headline>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {AUDIENCE.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--ld-border)] bg-[var(--ld-surface)] px-4 py-4"
            >
              <item.icon className="h-4 w-4 text-[#0202ff]" />
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--ld-muted)]">
                {item.label}
              </p>
              <p className="mt-1 text-[13px] font-bold leading-snug text-[var(--ld-text)]">
                {item.line}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-[1.55] text-[var(--ld-muted)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-xl border border-dashed border-[var(--ld-border)] bg-[var(--ld-panel)] px-4 py-3.5">
          <HeartHandshake className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
          <div>
            <p className="text-[12.5px] font-bold text-[var(--ld-text)]">
              Frontline staff are not app users.
            </p>
            <p className="mt-1 text-[11.5px] leading-[1.55] text-[var(--ld-muted)]">
              They receive a check-in message and a private link. Nothing else, ever — that is the
              design, not a limitation. The people doing the work should not have to learn a
              product to be heard.
            </p>
          </div>
        </div>

        <Next
          id="intro-helps"
          activeAction={activeAction}
          onAction={onAction}
          onInert={onInert}
          label="How it helps"
        />
      </div>
    </div>
  );
}

/* ── How it helps ─────────────────────────────────────────────────────────── */

const HELP = [
  {
    label: "Managers",
    lead: "Grow in the flow of work",
    points: [
      "A check-in that takes forty seconds, before the day starts.",
      "A 1:1 brief that is already written when the meeting lands.",
      "Practice the hard conversation before it is real.",
      "A review that starts from what happened, not from memory.",
    ],
  },
  {
    label: "HR",
    lead: "Leadership health, not survey noise",
    points: [
      "Risk and readiness by lifecycle stage, aggregate only.",
      "Individual answers never surface on the way up.",
      "A board pack that arrives on time, from the same numbers.",
      "No spreadsheet reconciliation between systems.",
    ],
  },
  {
    label: "BPO organisations",
    lead: "Make the floor visible",
    points: [
      "KPIs matched to the title, not one form for everyone.",
      "Two wellbeing questions written for that shift.",
      "Answered in Teams, or from a link — no install.",
      "One record for the manager, not a channel of noise.",
    ],
  },
];

function Helps({ activeAction, onAction, onInert }) {
  return (
    <div className={SHELL}>
      <div className="w-full max-w-4xl">
        <Eyebrow>How it helps</Eyebrow>
        <Headline>Three jobs, one set of evidence.</Headline>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {HELP.map((col) => (
            <div
              key={col.label}
              className="rounded-xl border border-[var(--ld-border)] bg-[var(--ld-surface)] px-4 py-4"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#0202ff]">
                {col.label}
              </p>
              <p className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ld-text)]">
                {col.lead}
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {col.points.map((point) => (
                  <li key={point} className="flex gap-1.5">
                    <span className="mt-[5px] h-1 w-1 flex-shrink-0 rounded-full bg-[#0202ff]" />
                    <span className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-5 text-[12px] text-[var(--ld-muted)]">
          Next: a new hire&rsquo;s first week, then the same system from the floor up.
        </p>

        <Next
          id="intro-start"
          activeAction={activeAction}
          onAction={onAction}
          onInert={onInert}
          label="Start the walkthrough"
        />
      </div>
    </div>
  );
}

export default function IntroScreen(props) {
  if (props.step?.variant === "who") return <Who {...props} />;
  if (props.step?.variant === "helps") return <Helps {...props} />;
  return <What {...props} />;
}
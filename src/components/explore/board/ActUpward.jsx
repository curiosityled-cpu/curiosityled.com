/**
 * Act 3 — Up the line.
 *
 * The same check-in read at two levels. The scope pills mirror Perform's scope
 * switcher; the roster uses the real TeamMemberRow, so the manager's read is the
 * product's own read.
 */
import React, { useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import TeamMemberRow from "@/components/team/TeamMemberRow";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import SourceChip from "@/components/explore/board/SourceChip";
import { ACTS, HEROES, TEAM_MEMBERS, TEAM_READ } from "@/lib/exploreBoardDemo";

const SCOPES = [
  { id: "manager", label: "My team" },
  { id: "director", label: "My portfolio" },
];

function Pulse({ pulse }) {
  return (
    <div className="px-5 py-4">
      <p className="text-[13.5px] font-semibold leading-snug text-[var(--ld-text)]">{pulse.headline}</p>
      <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[var(--ld-muted)]">{pulse.body}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {pulse.stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-[var(--ld-panel)] px-3 py-2">
            <p className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--ld-muted)]">{s.label}</p>
            <p className="mt-1 text-[16px] font-extrabold leading-none text-[var(--ld-text)]">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ManagerRead() {
  const read = TEAM_READ.manager;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <LeadSection label="Team pulse" description="Synthesised from this week's check-ins — a read, not a dashboard.">
          <Pulse pulse={read.pulse} />
        </LeadSection>

        <LeadSection
          label="Roster"
          description="Everyone in the line. Open a person for their KPIs and evidence."
        >
          <div className="divide-y divide-[var(--ld-border)]">
            {TEAM_MEMBERS.map((m) => (
              <TeamMemberRow key={m.id} member={m} isAtRisk={m.full_name === "Lena Ortiz"} />
            ))}
          </div>
        </LeadSection>
      </div>

      <div className="space-y-4">
        <LeadSection label="Outcomes" description="The team's goals, check-ins and assessments, rolled up.">
          <div className="grid grid-cols-2 gap-2 px-5 py-4">
            {read.tiles.map((t) => (
              <div key={t.label} className="rounded-xl border border-[var(--ld-border)] px-3 py-2.5">
                <p className="text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--ld-muted)]">{t.label}</p>
                <p className="mt-1 text-[18px] font-extrabold leading-none text-[var(--ld-text)]">{t.value}</p>
                <p className="mt-1 text-[10px] leading-tight text-[var(--ld-muted)]">{t.hint}</p>
              </div>
            ))}
          </div>
        </LeadSection>

        <LeadSection label="Needs attention" description="What Ebony should act on this morning.">
          <div className="px-5 py-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
              <div>
                <p className="text-[12px] font-semibold text-amber-900">Lena Ortiz · checked in 2 of 9 days</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-amber-800">
                  No assessment on file, 31 of 100 loads. Flagged for a conversation, not a rating.
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[var(--ld-border)] px-3 py-2.5">
              <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100">
                <ShieldCheck className="h-2.5 w-2.5 text-emerald-700" />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-[var(--ld-text)]">Marcus Bell · 4 of 5 days, ahead of target</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
                  78 loads and 22 check-ins. Nothing to action — the record speaks for him in March.
                </p>
              </div>
            </div>
          </div>
        </LeadSection>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-[var(--ld-text)]">Attendance column · Homebase</p>
            <p className="mt-0.5 text-[11px] leading-[1.45] text-[var(--ld-muted)]">
              The API is being evaluated. Until it is tested, timeliness is a manual line on the record.
            </p>
          </div>
          <SourceChip status="planned" />
        </div>
      </div>
    </div>
  );
}

function DirectorRead() {
  const read = TEAM_READ.director;
  return (
    <div className="space-y-4">
      <LeadSection label="Portfolio pulse" description="Accounts and managers, rolled up. No frontline day, person by person.">
        <Pulse pulse={read.pulse} />
      </LeadSection>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LeadSection label="Managers" description="Each manager's tree, rolled into four numbers.">
          <div className="divide-y divide-[var(--ld-border)]">
            {read.managers.map((m) => (
              <div key={m.name} className="flex items-center gap-3 px-5 py-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff]/10 text-xs font-semibold text-[#0202ff]">
                  {m.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[var(--ld-text)]">{m.name}</p>
                  <p className="truncate text-[10.5px] text-[var(--ld-muted)]">{m.team}</p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-4 text-right">
                  <div>
                    <p className="text-[12px] font-bold tabular-nums text-[var(--ld-text)]">{m.participation}%</p>
                    <p className="text-[9px] uppercase tracking-wide text-[var(--ld-muted)]">check-ins</p>
                  </div>
                  <div>
                    <p
                      className={`text-[12px] font-bold ${
                        m.loadPace === "Ahead" ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {m.loadPace}
                    </p>
                    <p className="text-[9px] uppercase tracking-wide text-[var(--ld-muted)]">load pace</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      m.tone === "green" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {m.flagged} flagged
                  </span>
                </div>
              </div>
            ))}
          </div>
        </LeadSection>

        <div className="space-y-4">
          <LeadSection label="What the director is not given" description="The line the board should hear explicitly.">
            <div className="space-y-2 px-5 py-4">
              {[
                "Every frontline check-in, person by person",
                "Wellbeing answers as text",
                "A manager's private conversations with Atreus",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-[var(--ld-muted)]" />
                  <span className="text-[12px] leading-[1.5] text-[var(--ld-muted)]">{line}</span>
                </div>
              ))}
              <p className="pt-1 text-[11.5px] leading-[1.5] text-[var(--ld-text)]">
                Andre acts on Dominic's tree, not on Dominic's people. The individual conversation
                stays where it can actually happen.
              </p>
            </div>
          </LeadSection>

          <LeadSection label="Where the director acts" description="The three moves this view exists for.">
            <div className="divide-y divide-[var(--ld-border)]">
              {[
                { title: "Open a manager conversation", body: "Dominic's participation has run at 38% for three weeks." },
                { title: "Move support", body: "Two people with no assessment in Healthcare — reassign the onboarding time." },
                { title: "Escalate with evidence", body: "Take the rollup to the COO instead of a set of anecdotes." },
              ].map((row) => (
                <div key={row.title} className="px-5 py-3">
                  <p className="text-[12.5px] font-semibold text-[var(--ld-text)]">{row.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{row.body}</p>
                </div>
              ))}
            </div>
          </LeadSection>
        </div>
      </div>
    </div>
  );
}

export default function ActUpward() {
  const [scope, setScope] = useState("manager");
  const act = ACTS[2];
  const read = TEAM_READ[scope];

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.upward}
        tiles={read.pulse.stats}
      />

      <div
        className="mb-5 inline-flex items-center gap-1 rounded-full border border-[var(--ld-border)] bg-[var(--ld-surface)] p-1 shadow-sm"
        role="tablist"
        aria-label="Scope"
      >
        {SCOPES.map((s) => {
          const active = s.id === scope;
          return (
            <button
              key={s.id}
              role="tab"
              aria-selected={active}
              onClick={() => setScope(s.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active ? "bg-[#0202ff] text-white shadow-sm" : "text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
              }`}
            >
              {s.label}
            </button>
          );
        })}
        <span className="px-2 text-[10.5px] text-[var(--ld-muted)]">
          {scope === "manager" ? "Ebony Clarke · Operations Manager" : "Andre Whitfield · Director"}
        </span>
      </div>

      {scope === "manager" ? <ManagerRead /> : <DirectorRead />}

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
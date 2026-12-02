/**
 * Act 4 — The year, not the moment.
 *
 * The record that builds around one person, the trend it exposes, and the
 * recency bias it removes from the annual review. Charting is deliberately
 * plain: the argument is the shape of the year, not the chart furniture.
 */
import React from "react";
import {
  CalendarCheck, Gauge, MessageSquare, BookOpen, Award, AlertTriangle, CheckCircle2,
} from "lucide-react";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import { ACTS, EVIDENCE, HEROES } from "@/lib/exploreBoardDemo";

const KIND = {
  checkin: { icon: CalendarCheck, className: "bg-blue-50 text-blue-600" },
  kpi: { icon: Gauge, className: "bg-[#0202ff]/10 text-[#0202ff]" },
  note: { icon: MessageSquare, className: "bg-violet-50 text-violet-600" },
  learning: { icon: BookOpen, className: "bg-amber-50 text-amber-600" },
  milestone: { icon: Award, className: "bg-emerald-50 text-emerald-600" },
};

function MiniBars({ label, data, max, tone }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">{label}</p>
        <p className="text-[10px] text-[var(--ld-muted)]">
          {data[0].value} → {data[data.length - 1].value}
        </p>
      </div>
      <div className="flex items-end gap-1.5">
        {data.map((d) => (
          <div key={d.month} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-14 w-full items-end">
              <div
                className={`w-full rounded-t-[3px] ${tone}`}
                style={{ height: `${Math.max(8, (d.value / max) * 100)}%` }}
              />
            </div>
            <span className="text-[9px] font-medium text-[var(--ld-muted)]">{d.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ActEvidence() {
  const act = ACTS[3];

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.evidence}
        tiles={EVIDENCE.totals.map((t) => ({ label: t.label, value: t.value, hint: t.hint }))}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LeadSection
          label={`The record · ${EVIDENCE.person}`}
          description={`${EVIDENCE.period} — check-ins, KPIs, dated observations and learning.`}
        >
          <div className="px-5 py-4">
            <ol className="relative space-y-3.5 border-l border-[var(--ld-border)] pl-5">
              {EVIDENCE.timeline.map((entry) => {
                const kind = KIND[entry.kind] || KIND.checkin;
                const Icon = kind.icon;
                return (
                  <li key={`${entry.when}-${entry.title}`} className="relative">
                    <span
                      className={`absolute -left-[30px] flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-[var(--ld-surface)] ${kind.className}`}
                    >
                      <Icon className="h-2.5 w-2.5" />
                    </span>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ld-muted)]">
                      {entry.when}
                    </p>
                    <p className="text-[12.5px] font-semibold leading-snug text-[var(--ld-text)]">{entry.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{entry.detail}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </LeadSection>

        <div className="space-y-4">
          <LeadSection label="The shape of the year" description="Six months of the same two measures, side by side.">
            <div className="space-y-4 px-5 py-4">
              <MiniBars
                label="Loads per day"
                data={EVIDENCE.trend.map((t) => ({ month: t.month, value: t.loads }))}
                max={8}
                tone="bg-[#0202ff]"
              />
              <MiniBars
                label="Wellbeing · energy"
                data={EVIDENCE.trend.map((t) => ({ month: t.month, value: t.energy }))}
                max={5}
                tone="bg-emerald-500"
              />
              <p className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
                Nothing here is a surprise in March. The manager can see the September dip and the
                recovery without reconstructing either from memory.
              </p>
            </div>
          </LeadSection>

          <LeadSection label="The March review" description="What the same conversation is built on.">
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-800">
                  <AlertTriangle className="h-3 w-3" /> Without the record
                </p>
                <ul className="space-y-1.5">
                  {EVIDENCE.comparison.without.map((line) => (
                    <li key={line} className="text-[11.5px] leading-[1.45] text-amber-900">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> With the record
                </p>
                <ul className="space-y-1.5">
                  {EVIDENCE.comparison.with.map((line) => (
                    <li key={line} className="text-[11.5px] leading-[1.45] text-emerald-900">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </LeadSection>
        </div>
      </div>

      <div className="mt-4">
        <LeadSection label="What the manager can do with it" description="The record is only worth keeping if it changes the next conversation.">
          <div className="grid gap-0 divide-y divide-[var(--ld-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {EVIDENCE.reviewUses.map((use, i) => (
              <div key={use.title} className="px-5 py-4">
                <p className="text-[10px] font-bold tabular-nums text-[var(--ld-accent)]">
                  0{i + 1}
                </p>
                <p className="mt-1 text-[12.5px] font-semibold text-[var(--ld-text)]">{use.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">{use.detail}</p>
              </div>
            ))}
          </div>
        </LeadSection>
      </div>

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
/**
 * Act 1 — Who sees what.
 *
 * The board starts at the org chart, then reads the visibility model one level
 * at a time. The chart is the real TeamHierarchyView component, fed demo nodes,
 * so what a board sees is what a customer sees.
 */
import React, { useState } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import TeamHierarchyView from "@/components/team/TeamHierarchyView";
import LeadSection from "@/components/lead/ui/LeadSection";
import ActHero from "@/components/explore/board/ActHero";
import ProofNote from "@/components/explore/board/ProofNote";
import { ACTS, HIERARCHY, HEROES, LEVELS, VISIBILITY } from "@/lib/exploreBoardDemo";

const CELL = {
  own: { label: "Own", className: "bg-[#0202ff]/10 text-[#0202ff] border-[#0202ff]/20" },
  team: { label: "Team", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rollup: { label: "Rollup", className: "bg-amber-50 text-amber-700 border-amber-200" },
  none: { label: "—", className: "bg-transparent text-[var(--ld-muted)] border-transparent" },
};

function LevelLens({ level }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-xs font-bold text-white">
          {level.person.split(" ").map((p) => p[0]).slice(0, 2).join("")}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--ld-text)]">{level.person}</p>
          <p className="text-[11px] text-[var(--ld-muted)]">{level.role}</p>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
          This level sees
        </p>
        <ul className="space-y-1.5">
          {level.sees.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Eye className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
              <span className="text-[12px] leading-[1.45] text-[var(--ld-text)]">{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] px-3 py-2.5">
        <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
          <EyeOff className="h-3 w-3" /> Deliberately not shown
        </p>
        <ul className="space-y-1">
          {level.notSees.map((line) => (
            <li key={line} className="text-[11.5px] leading-[1.45] text-[var(--ld-muted)]">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ActHierarchy() {
  const [levelId, setLevelId] = useState("manager");
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[2];
  const act = ACTS[0];

  return (
    <div>
      <ActHero
        eyebrow={`Act ${act.n} · ${act.label}`}
        headline={act.outcome}
        sub={act.sub}
        image={HEROES.hierarchy}
        tiles={[
          { label: "Levels", value: "5" },
          { label: "People", value: "10" },
          { label: "Accounts", value: "2" },
          { label: "Cross-team views", value: "0" },
        ]}
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {LEVELS.map((l) => {
          const active = l.id === levelId;
          return (
            <button
              key={l.id}
              onClick={() => setLevelId(l.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0202ff] text-white shadow-sm"
                  : "border border-[var(--ld-border)] bg-[var(--ld-surface)] text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
              }`}
            >
              {l.label}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LeadSection
          label="Reporting structure"
          description="Built from the manager each person is assigned to. It draws itself."
        >
          <TeamHierarchyView nodes={HIERARCHY} />
        </LeadSection>

        <LeadSection
          label={`${level.label} view`}
          description="The same organisation, read at the level that has to act on it."
        >
          <div className="px-5 py-4">
            <LevelLens level={level} />
          </div>
        </LeadSection>
      </div>

      <div className="mt-5">
        <LeadSection
          label="Visibility matrix"
          description="What each level reads, and in what form. Own = their own record. Team = person by person inside their line. Rollup = aggregated, never individual answers."
        >
          <div className="overflow-x-auto px-5 py-4">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr>
                  <th className="pb-2 text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
                    Data
                  </th>
                  {LEVELS.map((l) => (
                    <th
                      key={l.id}
                      className={`pb-2 text-center text-[10px] font-bold uppercase tracking-widest ${
                        l.id === levelId ? "text-[#0202ff]" : "text-[var(--ld-muted)]"
                      }`}
                    >
                      {l.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VISIBILITY.rows.map((row) => (
                  <tr key={row.label} className="border-t border-[var(--ld-border)]">
                    <td className="py-2.5 pr-3 text-[12px] text-[var(--ld-text)]">{row.label}</td>
                    {LEVELS.map((l) => {
                      const cell = CELL[row.values[l.id]] || CELL.none;
                      return (
                        <td key={l.id} className="py-2.5 text-center">
                          <span
                            className={`inline-flex min-w-[46px] justify-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cell.className}`}
                          >
                            {cell.label}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-start gap-2 border-t border-[var(--ld-border)] px-5 py-3">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#0202ff]" />
            <p className="text-[11.5px] leading-[1.5] text-[var(--ld-muted)]">
              Wellbeing answers stay with the person and their manager. Directors and above read the
              aggregate — the number that tells them whether the floor is steady, not the sentence
              that explains one bad day.
            </p>
          </div>
        </LeadSection>
      </div>

      <ProofNote>{act.proof}</ProofNote>
    </div>
  );
}
import React from "react";
import { Users } from "lucide-react";
import { DevEmpty, DevRowsSkeleton } from "./DevSection";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/** One person's development, read at a glance: what they started, what they finished. */
function PersonRow({ person }) {
  const percent = person.started
    ? Math.round((person.completed / person.started) * 100)
    : 0;

  return (
    <li className="rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-[#3B7890]/15 text-[11px] font-bold text-[#3B7890] dark:text-[#6fb4cd]">
          {initials(person.name) || <Users className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[var(--pf-text)]">{person.name}</p>
          <p className="truncate text-[11px] text-[var(--pf-muted)]">
            {person.role || "No role recorded"}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-3 text-right">
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Learning</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.started ? `${person.completed}/${person.started}` : "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Journeys</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.journeys.enrolled || "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--pf-muted)]">Assessment</p>
            <p className="text-[12px] font-semibold tabular-nums text-[var(--pf-text)]">
              {person.assessment != null ? `${person.assessment}%` : "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
        <div className="h-full rounded-full bg-[#0202ff]" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

/** Everyone in the reporting line and where their development actually stands. */
export default function TeamGrowthPeople({ people = [], loading = false }) {
  if (loading) return <DevRowsSkeleton rows={4} />;

  if (!people.length) {
    return (
      <DevEmpty
        icon={Users}
        title="No one reports to you yet"
        text="When people join your reporting line, their journeys, courses and assessments appear here."
      />
    );
  }

  return (
    <ul className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
      {people.map((person) => (
        <PersonRow key={person.email} person={person} />
      ))}
    </ul>
  );
}
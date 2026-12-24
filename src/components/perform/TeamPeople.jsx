/**
 * TeamPeople — who is in the leader's team, and how each person stands.
 *
 * Two kinds of people sit in one reporting line: registered members, who carry
 * goals and weekly check-ins, and roster-only frontline staff, who never log in
 * but do check in daily. Both are listed here, because a manager's team is the
 * people who report to them, not the people who happen to have an account.
 */
import React from "react";
import { AlertTriangle } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

function daysAgo(value) {
  const day = value ? String(value).slice(0, 10) : null;
  if (!day) return "No check-in on record";
  const then = new Date(`${day}T12:00:00`).getTime();
  const days = Math.round((Date.now() - then) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Checked in today";
  if (days === 1) return "Checked in yesterday";
  return `Last check-in ${days} days ago`;
}

export default function TeamPeople({ rollup }) {
  const members = rollup?.members || [];
  const frontline = rollup?.frontline_members || [];
  const atRisk = new Set((rollup?.at_risk || []).map((row) => row.email));

  const people = [
    ...members.map((member) => ({
      key: member.id || member.email,
      name: member.full_name || member.email,
      context: [member.current_role, member.app_role].filter(Boolean).join(" · "),
      detail: daysAgo(member.checkins?.last_submitted),
      atRisk: atRisk.has(member.email),
    })),
    ...frontline.map((person) => ({
      key: person.id || person.email,
      name: person.name || person.email,
      context: [person.job_title, person.team].filter(Boolean).join(" · "),
      detail: daysAgo(person.last_check_in_at),
      atRisk: false,
    })),
  ];

  if (people.length === 0) {
    return (
      <LeadCard>
        <p className="text-sm font-semibold text-[var(--ld-text)]">Nobody reports to you yet</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
          Your team appears here once people are given you as their manager, or frontline staff
          are aligned to you in the roster.
        </p>
      </LeadCard>
    );
  }

  return (
    <LeadCard padded={false} className="overflow-hidden">
      {people.map((person) => (
        <div
          key={person.key}
          className="flex items-center gap-3 border-b border-[var(--ld-border)] px-5 py-3 last:border-0"
        >
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[var(--ld-panel)]">
            <span className="text-xs font-bold text-[var(--ld-muted)]">
              {(person.name || "?")[0].toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[var(--ld-text)]">{person.name}</p>
            <p className="truncate text-[11px] text-[var(--ld-muted)]">{person.context}</p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            {person.atRisk && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                <AlertTriangle className="h-2.5 w-2.5" /> Needs attention
              </span>
            )}
            <span className="text-[11px] text-[var(--ld-muted)]">{person.detail}</span>
          </div>
        </div>
      ))}
    </LeadCard>
  );
}
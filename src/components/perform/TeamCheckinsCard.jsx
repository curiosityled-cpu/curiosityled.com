/**
 * TeamCheckinsCard — the team's check-in participation, the counterpart of the
 * person's own "Your check-ins" card: how much of the team is checking in, who
 * is still to, and the way into the team's history.
 *
 * At directs depth each member carries their latest check-in week, so the card
 * reads this week. Above that the rollup is aggregated and the only figure the
 * workspace returns is participation on record, which the card says plainly.
 */
import React from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, ChevronRight } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

function mondayOfThisWeek() {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export default function TeamCheckinsCard({ rollup }) {
  const size = rollup?.scope_size || 0;
  const participation = rollup?.aggregates?.checkins?.participation_pct ?? 0;
  const members = rollup?.members || [];
  const frontline = rollup?.frontline_members || [];
  const weekStart = mondayOfThisWeek();

  // Registered members carry their latest check-in week; roster-only frontline
  // staff carry the date of their last daily check-in. Both are people in scope,
  // so both count towards who has checked in this week.
  const people = [
    ...members.map((member) => ({
      name: member.full_name || member.email,
      last: member.checkins?.last_submitted || null,
    })),
    ...frontline.map((person) => ({
      name: person.name || person.email,
      last: (person.last_check_in_at || "").slice(0, 10) || null,
    })),
  ];
  const total = Math.max(size, people.length);

  // Only at directs depth does the roster cover the whole scope, so only then
  // can the card name who is still to check in this week.
  const known = people.length > 0 && people.length === total;
  const waiting = known
    ? people.filter((person) => !person.last || person.last < weekStart).map((person) => person.name)
    : [];
  const checkedIn = known ? total - waiting.length : Math.round((participation / 100) * total);
  const percent = known && total > 0 ? Math.round((checkedIn / total) * 100) : participation;

  return (
    <LeadCard>
      <div className="flex items-center gap-2">
        <CalendarCheck className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
        <p className="text-sm font-semibold text-[var(--ld-text)] flex-1">
          {known ? "This week" : "Participation"}
        </p>
        <span className="text-xs font-semibold text-[var(--ld-muted)] tabular-nums">
          {checkedIn} of {total}
        </span>
      </div>

      <div className="mt-2 h-1.5 rounded-full bg-[var(--ld-panel)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--ld-accent)]"
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ld-muted)]">
        {known
          ? `${percent}% of your team has checked in this week.${
              waiting.length > 0 ? ` ${waiting.length} still to check in.` : ""
            }`
          : `${participation}% of your team has a check-in on record.`}
      </p>

      {waiting.length > 0 && (
        <p className="mt-1 truncate text-[11px] text-[var(--ld-muted)]">
          Waiting on {waiting.slice(0, 3).join(", ")}
          {waiting.length > 3 ? ` +${waiting.length - 3} more` : ""}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link
          to="/team?scope=checkins"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0202ff]"
        >
          Check-In History <ChevronRight className="w-3 h-3" />
        </Link>
        <Link
          to="/team?scope=checkins&tab=insights"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ld-muted)]"
        >
          Check-in insights <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
    </LeadCard>
  );
}
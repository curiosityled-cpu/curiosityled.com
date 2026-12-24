/**
 * TeamDetailDialog — one person's detail, opened from the team cards.
 *
 * The cards beside it are a summary: three numbers per person is all that fits in
 * a row. This is the same team read at full size, so a leader can see who reports
 * to whom, when each person last checked in, and where their development actually
 * stands, without leaving the page they were reading.
 */
import React from "react";
import { AlertCircle, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function initials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"
  );
}

function daysAgo(value) {
  const day = value ? String(value).slice(0, 10) : null;
  if (!day) return "None on record";
  const then = new Date(`${day}T12:00:00`).getTime();
  const days = Math.round((Date.now() - then) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

/** One entry, whichever shape the card that opened the dialog works in. */
function normalize(entry) {
  const growth = entry.growth || {};
  const learning = entry.learner_progress || growth.learning || {};
  const journeys = entry.journeys || growth.journeys || {};

  return {
    email: entry.email,
    name: entry.full_name || entry.name || entry.email,
    role: entry.current_role || entry.role || entry.app_role || "",
    managerEmail: entry.parent_email || null,
    isFrontline: !!(entry.is_frontline ?? entry.frontline),
    atRisk: !!entry.at_risk,
    reports: entry.report_count ?? 0,
    lastCheckIn: entry.checkins?.last_submitted || entry.last_check_in_at || null,
    checkInCount: entry.checkins?.submitted_count ?? null,
    goals: entry.goals || null,
    learning: {
      started: learning.started ?? entry.started ?? 0,
      completed: learning.completed ?? entry.completed ?? 0,
      inProgress: learning.in_progress ?? null,
    },
    journeys: {
      enrolled: journeys.enrolled ?? 0,
      inProgress: journeys.in_progress ?? null,
    },
    assessment: entry.assessments?.latest_overall_pct ?? growth.assessment ?? entry.assessment ?? null,
    depth: entry.depth ?? 0,
  };
}

function Metric({ label, value }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

function PersonCard({ person, managerName }) {
  const learning = person.learning.started
    ? `${person.learning.completed}/${person.learning.started}`
    : "—";

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <span
          className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-[11px] font-bold ${
            person.isFrontline ? "bg-muted text-muted-foreground" : "bg-[#0202ff]/10 text-[#0202ff]"
          }`}
        >
          {initials(person.name)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-foreground">{person.name}</p>
            {person.atRisk && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                <AlertCircle className="h-2.5 w-2.5" /> Needs attention
              </span>
            )}
            {person.isFrontline && (
              <span className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                Frontline
              </span>
            )}
            {person.reports > 0 && (
              <span className="text-[10px] text-muted-foreground">
                {person.reports} {person.reports === 1 ? "report" : "reports"}
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {person.role || person.email}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {managerName ? `Reports to ${managerName}` : "Reports to you"} · {person.email}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 sm:grid-cols-4">
        <Metric label="Last check-in" value={daysAgo(person.lastCheckIn)} />
        <Metric label="Goals" value={person.goals?.total ? `${person.goals.completed || 0}/${person.goals.total}` : "—"} />
        <Metric label="Learning" value={learning} />
        <Metric label="Journeys" value={person.journeys.enrolled || "—"} />
        <Metric label="Assessment" value={person.assessment != null ? `${person.assessment}%` : "—"} />
        <Metric label="Check-ins" value={person.checkInCount != null ? person.checkInCount : "—"} />
      </dl>
    </li>
  );
}

export default function TeamDetailDialog({ open, onOpenChange, title, subtitle, entries = [] }) {
  const people = entries.map(normalize);
  const names = new Map(people.map((person) => [person.email, person.name]));
  const ordered = [...people].sort(
    (a, b) => a.depth - b.depth || a.name.localeCompare(b.name)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto pr-1">
          {ordered.length === 0 ? (
            <div className="py-10 text-center">
              <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nobody in this view yet.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {ordered.map((person) => (
                <PersonCard
                  key={person.email}
                  person={person}
                  managerName={person.managerEmail ? names.get(person.managerEmail) : null}
                />
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
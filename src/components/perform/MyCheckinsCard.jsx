/**
 * MyCheckinsCard — this week's check-in standing, with the way into the
 * person's own history and into their check-in insights. Read-only: capture
 * and editing stay in Check-In History.
 */
import React from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, ChevronRight } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

export default function MyCheckinsCard({ standing }) {
  const { done = 0, elapsed = 0, missed = [], checkedToday = false } = standing || {};
  const pct = elapsed > 0 ? Math.round((done / elapsed) * 100) : 0;

  return (
    <LeadCard>
      <div className="flex items-center gap-2">
        <CalendarCheck className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
        <p className="text-sm font-semibold text-[var(--ld-text)] flex-1">This week</p>
        <span className="text-xs font-semibold text-[var(--ld-muted)] tabular-nums">
          {done} of {elapsed}
        </span>
      </div>

      <div className="mt-2 h-1.5 rounded-full bg-[var(--ld-panel)] overflow-hidden">
        <div className="h-full rounded-full bg-[var(--ld-accent)]" style={{ width: `${pct}%` }} />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ld-muted)]">
        {checkedToday ? "Today's check-in is in." : "Today's check-in is still open."}
        {missed.length > 0
          ? ` ${missed.length} earlier ${missed.length === 1 ? "day" : "days"} missed.`
          : ""}
      </p>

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
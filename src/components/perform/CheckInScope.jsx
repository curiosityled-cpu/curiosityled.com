/**
 * CheckInScope — the Check-ins scope of Perform.
 *
 * One subject read two ways: the day-by-day record, where any day is read or
 * captured for yourself or a person in scope, and the question-level insights
 * built from what people actually reported.
 */
import React, { useEffect, useState } from "react";
import { CalendarDays, LineChart } from "lucide-react";
import { cn } from "@/lib/utils";
import CheckInHistory from "@/components/performance-mgmt/oneonone/CheckInHistory";
import CheckInInsightsExplorer from "@/components/checkin/CheckInInsightsExplorer";

const VIEWS = [
  { id: "history", label: "Check-In History", icon: CalendarDays },
  { id: "insights", label: "Insights", icon: LineChart },
];

export default function CheckInScope({ user, defaultAudience = "self", initialView = "history" }) {
  const [view, setView] = useState(
    VIEWS.some((v) => v.id === initialView) ? initialView : "history"
  );

  // A link can ask for a view while this scope is already on screen
  // (?tab=insights), so a changed request is followed, not just the first one.
  useEffect(() => {
    if (VIEWS.some((v) => v.id === initialView)) setView(initialView);
  }, [initialView]);

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Check-ins views"
        className="flex w-fit gap-1 rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] p-1"
      >
        {VIEWS.map((v) => {
          const Icon = v.icon;
          const active = view === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(v.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[var(--ld-surface)] text-[var(--ld-text)] shadow-sm"
                  : "text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {v.label}
            </button>
          );
        })}
      </div>

      {view === "insights" ? (
        <CheckInInsightsExplorer
          scope="team"
          defaultAudience={defaultAudience}
          title="Check-in insights"
          subtitle="Built from the questions actually asked in daily check-ins. Read just your own, yours with your direct reports, or your whole team."
        />
      ) : (
        <CheckInHistory user={user} />
      )}
    </div>
  );
}
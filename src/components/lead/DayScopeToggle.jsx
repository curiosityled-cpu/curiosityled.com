import React from "react";
import { cn } from "@/lib/utils";

/**
 * The Lead page's two views: the manager's own day, and their team's day.
 *
 * One control, so switching is a single tap and the page never grows a second
 * navigation layer beside the app's own.
 */
const SCOPES = [
  { id: "mine", label: "My Day" },
  { id: "team", label: "Team's Day" },
];

export default function DayScopeToggle({ value, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Lead view"
      className="inline-flex items-center gap-1 rounded-full border border-[var(--ld-border)] bg-[var(--ld-panel)] p-1"
    >
      {SCOPES.map((scope) => {
        const active = value === scope.id;
        return (
          <button
            key={scope.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(scope.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              active
                ? "bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]"
                : "text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
            )}
          >
            {scope.label}
          </button>
        );
      })}
    </div>
  );
}
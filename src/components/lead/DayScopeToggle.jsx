import React from "react";

/**
 * The Lead page's two views: the manager's own day, and their team's day.
 *
 * Deliberately the same control as Perform's ScopeSwitcher — one pill bar, one
 * active fill — so switching scope feels identical wherever a manager meets it.
 */
const SCOPES = [
  { id: "mine", label: "My Day" },
  { id: "team", label: "Team's Day" },
];

export default function DayScopeToggle({ value, onChange }) {
  return (
    <div
      className="inline-flex items-center gap-1 p-1 rounded-full border border-[var(--ld-border)] bg-[var(--ld-surface)] shadow-sm mb-5"
      role="tablist"
      aria-label="Lead view"
    >
      {SCOPES.map((scope) => {
        const active = scope.id === value;
        return (
          <button
            key={scope.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(scope.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              active
                ? "bg-[#0202ff] text-white shadow-sm"
                : "text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
            }`}
          >
            {scope.label}
          </button>
        );
      })}
    </div>
  );
}
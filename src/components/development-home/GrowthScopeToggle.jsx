import React from "react";

/**
 * GrowthScopeToggle — the two Develop scopes: the person's own growth and the
 * growth of the people who report to them. One control, two views.
 */
const OPTIONS = [
  { id: "mine", label: "My growth" },
  { id: "team", label: "My team's growth" },
];

export default function GrowthScopeToggle({ value, onChange }) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] p-1 shadow-sm"
      role="tablist"
      aria-label="Development scope"
    >
      {OPTIONS.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              active
                ? "bg-[#0202ff] text-white shadow-sm"
                : "text-[var(--pf-muted)] hover:text-[var(--pf-text)]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
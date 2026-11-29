import React from "react";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";

const STATUS_TONE = { executed: "active", allowed: "info", denied: "blocked", failed: "blocked" };

export default function ActionAuditPanel({ entries = [] }) {
  return (
    <LeadCard padded={false}>
      <div className="border-b border-[var(--ld-border)] px-5 py-4">
        <h2 className="text-base font-bold text-[var(--ld-text)]">What Atreus did</h2>
        <p className="mt-1 text-sm text-[var(--ld-muted)]">
          Every request, the person it resolved to, whether it was allowed, and what changed.
        </p>
      </div>

      <div className="divide-y divide-[var(--ld-border)]">
        {entries.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-[var(--ld-muted)]">No activity recorded yet.</p>
        )}
        {entries.map((entry) => (
          <div key={entry.id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--ld-text)]">{entry.action_key}</p>
                <StatusPill tone={STATUS_TONE[entry.status] || "neutral"}>{entry.status}</StatusPill>
                <span className="text-[11px] font-medium text-[var(--ld-muted)]">{entry.operation}</span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--ld-text)]">{entry.summary}</p>
              <p className="mt-0.5 truncate text-[11px] text-[var(--ld-muted)]">{entry.user_email}</p>
            </div>
            <p className="flex-none text-[11px] text-[var(--ld-muted)]">
              {entry.created_date ? new Date(entry.created_date).toLocaleString() : ""}
            </p>
          </div>
        ))}
      </div>
    </LeadCard>
  );
}
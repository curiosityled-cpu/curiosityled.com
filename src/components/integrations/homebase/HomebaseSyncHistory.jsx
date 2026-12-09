import React from "react";
import LeadCard from "@/components/lead/ui/LeadCard";

const STATUS_STYLES = {
  success: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  partial: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  failed: "bg-rose-500/10 text-rose-700 border-rose-500/20",
  running: "bg-blue-500/10 text-blue-700 border-blue-500/20",
};

const TRIGGER_LABELS = { manual: "Manual", scheduled: "Scheduled", test: "Test" };

/** What each sync did, newest first. Never shows a credential. */
export default function HomebaseSyncHistory({ runs = [] }) {
  return (
    <LeadCard className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-[var(--ld-text)]">Sync history</p>
        <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
          Each run is recorded per client, with what it read and what it wrote.
        </p>
      </div>

      {!runs.length ? (
        <p className="py-6 text-center text-sm text-[var(--ld-muted)]">No syncs yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--ld-border)]">
          {runs.map((run) => (
            <li key={run.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      STATUS_STYLES[run.status] || STATUS_STYLES.running
                    }`}
                  >
                    {run.status}
                  </span>
                  <span className="text-xs font-medium text-[var(--ld-text)]">
                    {TRIGGER_LABELS[run.trigger] || run.trigger}
                  </span>
                  <span className="text-[11px] text-[var(--ld-muted)]">
                    {run.started_at ? new Date(run.started_at).toLocaleString() : ""}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--ld-muted)]">
                  {run.records_written || 0} written · {run.records_read || 0} read
                  {run.triggered_by_email ? ` · ${run.triggered_by_email}` : ""}
                </p>
                {run.error && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-rose-600">{run.error}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </LeadCard>
  );
}
import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  Clock,
  Database,
  Lock,
  MessageSquare,
  Plug,
} from "lucide-react";
import { integrationStatusStyle } from "@/lib/integrationCatalog";

const ICONS = {
  clock: Clock,
  bot: Bot,
  calendar: CalendarDays,
  database: Database,
  message: MessageSquare,
};

/**
 * One card in the integration library. It shows what the integration is and
 * how its credential is held; it never shows a credential or tenant data.
 */
export default function IntegrationCard({ entry, statusKey, statusNote }) {
  const Icon = ICONS[entry.icon] || Plug;
  const status = integrationStatusStyle(statusKey);
  const actionable = !!entry.path;

  const body = (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-[var(--ld-border)] bg-[var(--ld-surface)] p-5 shadow-[0_1px_2px_rgba(26,26,26,0.04),0_10px_28px_-20px_rgba(26,26,26,0.25)] transition-shadow hover:shadow-[0_2px_6px_rgba(26,26,26,0.06),0_18px_38px_-24px_rgba(26,26,26,0.3)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--ld-panel)] text-[var(--ld-text)]">
          <Icon className="h-5 w-5" />
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <div className="flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
          {entry.category}
        </p>
        <h3 className="mt-1 text-base font-bold text-[var(--ld-text)]">{entry.name}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ld-muted)]">{entry.description}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {entry.dataTypes.map((type) => (
          <span
            key={type}
            className="rounded-md bg-[var(--ld-panel)] px-2 py-1 text-[11px] font-medium text-[var(--ld-muted)]"
          >
            {type}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[var(--ld-border)] pt-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ld-muted)]">
          <Lock className="h-3 w-3" />
          {entry.credentialModel}
        </span>
        {actionable ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ld-accent)]">
            {statusNote || "Open"}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        ) : (
          <span className="text-[11px] text-[var(--ld-muted)]">{statusNote || "No setup needed"}</span>
        )}
      </div>
    </div>
  );

  if (!actionable) return body;

  return (
    <Link to={entry.path} className="block h-full">
      {body}
    </Link>
  );
}
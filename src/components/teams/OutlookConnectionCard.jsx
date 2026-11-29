import React from "react";
import { CalendarClock } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

/**
 * Outlook, per person.
 *
 * The tenant switch above records what the organisation allows. This panel says
 * what the connection actually is: each person signs in with their own work
 * account, so one mailbox is never read on everyone's behalf. The Microsoft app
 * credentials are workspace credentials, so they are entered in the connector
 * settings, never in this console.
 */
export default function OutlookConnectionCard({ config }) {
  const allowed = !!config?.context_sources?.outlook_calendar;
  const domains = (config?.allowed_domains || []).filter(Boolean);

  const rows = [
    {
      label: "Calendar context allowed by this tenant",
      value: allowed ? "Yes" : "No — switch it on above",
    },
    {
      label: "Work email must be on",
      value: domains.length ? domains.join(", ") : "Any address inside your Microsoft tenant",
    },
    {
      label: "Personal sign-in",
      value:
        "Each person connects their own work account. A workspace administrator registers the Microsoft app once in the connector settings; the client ID and secret are never entered here.",
    },
  ];

  return (
    <LeadCard>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-md bg-[var(--ld-panel)] text-[var(--ld-muted)]">
          <CalendarClock className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[var(--ld-text)]">Outlook — each person signs in for themselves</h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            Atreus never reads one shared mailbox on everyone&rsquo;s behalf. Each person connects their own work
            account, and only that person&rsquo;s calendar is read.
          </p>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-[var(--ld-border)] rounded-lg border border-[var(--ld-border)]">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--ld-muted)]">{label}</dt>
            <dd className="text-sm text-[var(--ld-text)] sm:max-w-[60%] sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 rounded-lg bg-[var(--ld-panel)] px-3 py-2 text-xs text-[var(--ld-muted)]">
        A calendar that is not your client&rsquo;s stays private to that person. The organisation sees nothing from it
        unless they choose to share it.
      </p>
    </LeadCard>
  );
}
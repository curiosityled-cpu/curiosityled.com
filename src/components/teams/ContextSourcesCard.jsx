import React, { useEffect, useState } from "react";
import { CalendarClock, Eye, Users } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const SOURCES = [
  {
    key: "outlook_calendar",
    label: "Outlook calendar",
    icon: CalendarClock,
    hint: "Meeting load, focus time, and back-to-back stretches.",
  },
  {
    key: "viva_insights",
    label: "Viva Insights",
    icon: Eye,
    hint: "Collaboration and focus signals Microsoft already computes.",
  },
  {
    key: "teams_org_directory",
    label: "Teams org directory",
    icon: Users,
    hint: "Who reports to whom, so a manager's question reaches the right people.",
  },
];

/**
 * What outside context this tenant permits Atreus to read.
 *
 * The switch is the tenant's permission, not the person's. Every source stays
 * dark until the individual themselves signs in to Microsoft, so no calendar is
 * read on someone's behalf just because their employer allowed it.
 */
export default function ContextSourcesCard({ config, onSave, busy, canConfigure }) {
  const [form, setForm] = useState(() => config?.context_sources || {});

  useEffect(() => {
    setForm(config?.context_sources || {});
  }, [config]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <LeadCard>
      <h2 className="text-base font-bold text-[var(--ld-text)]">Context Atreus may read</h2>
      <p className="mt-1 text-sm text-[var(--ld-muted)]">
        A switch here records what the organisation allows. It does not open anyone's mailbox: each source stays dark
        until the person themselves signs in to Microsoft, and they can withdraw that at any time.
      </p>

      <div className="mt-4 space-y-2">
        {SOURCES.map(({ key, label, icon: Icon, hint }) => {
          const allowed = !!form[key];
          return (
            <div
              key={key}
              className="flex items-start justify-between gap-4 rounded-lg border border-[var(--ld-border)] px-3 py-2.5"
            >
              <div className="flex min-w-0 gap-3">
                <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-md bg-[var(--ld-panel)] text-[var(--ld-muted)]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--ld-text)]">{label}</p>
                  <p className="text-xs text-[var(--ld-muted)]">{hint}</p>
                  <p className="mt-1 text-[11px] font-medium text-[var(--ld-muted)]">
                    {allowed
                      ? "Allowed by the tenant · waiting on each person's Microsoft sign-in"
                      : "Not allowed"}
                  </p>
                </div>
              </div>
              <Switch
                checked={allowed}
                onCheckedChange={(next) => set(key, next)}
                disabled={!canConfigure}
                aria-label={`Allow Atreus to read ${label}`}
              />
            </div>
          );
        })}
      </div>

      {canConfigure ? (
        <div className="mt-4 flex justify-end">
          <Button onClick={() => onSave?.({ context_sources: form })} disabled={busy}>
            {busy ? "Saving…" : "Save context sources"}
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-[var(--ld-muted)]">
          Only an HR administrator or above can change what the organisation allows.
        </p>
      )}
    </LeadCard>
  );
}
import React from "react";
import { ShieldCheck, ShieldAlert, Clock3, KeyRound } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";

const SOURCE_LABELS = {
  outlook_calendar: "Outlook calendar",
  viva_insights: "Viva Insights",
  teams_org_directory: "Teams directory",
};

const MODE_LABELS = {
  verified_email: "Verified work email",
  admin_managed: "Administrator mapping",
  hybrid: "Email, with administrator review",
};

function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-1 border-b border-[var(--ld-border)] py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ld-muted)]">{label}</span>
      <div className="text-sm text-[var(--ld-text)] sm:text-right">{children}</div>
    </div>
  );
}

export default function TenantConfigPanel({ config }) {
  if (!config) return null;
  const sources = Object.entries(config.context_sources || {});

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <LeadCard>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[var(--ld-text)]">Microsoft 365 tenant</h2>
            <p className="mt-1 text-sm text-[var(--ld-muted)]">
              The organisation that approved Atreus, kept separate from what any one person is allowed to do.
            </p>
          </div>
          <StatusPill tone={config.status === "active" ? "active" : "pending"}>
            {config.status === "active" ? "Approved" : "Pending approval"}
          </StatusPill>
        </div>

        <div className="mt-3">
          <Row label="Tenant">
            <span className="font-mono text-xs">{config.microsoft_tenant_id}</span>
          </Row>
          <Row label="Identity check">{MODE_LABELS[config.identity_mode] || config.identity_mode}</Row>
          <Row label="Tenant must match">
            {config.require_tenant_match ? "Yes — a guest from another tenant is refused" : "No"}
          </Row>
          <Row label="Allowed email domains">
            {(config.allowed_domains || []).length
              ? (config.allowed_domains || []).join(", ")
              : "Any address in the tenant"}
          </Row>
        </div>
      </LeadCard>

      <div className="space-y-4">
        <LeadCard>
          <h2 className="text-base font-bold text-[var(--ld-text)]">Context Atreus may read</h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            Only what the tenant has connected and each person has consented to. Nothing here is assumed.
          </p>
          <ul className="mt-3 space-y-2">
            {sources.map(([key, on]) => (
              <li key={key} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-[var(--ld-text)]">{SOURCE_LABELS[key] || key}</span>
                {on ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ld-muted)]">
                    <ShieldAlert className="h-3.5 w-3.5" /> Not connected
                  </span>
                )}
              </li>
            ))}
          </ul>
        </LeadCard>

        <LeadCard>
          <h2 className="text-base font-bold text-[var(--ld-text)]">Background sync</h2>
          <div className="mt-2 space-y-2 text-sm text-[var(--ld-text)]">
            <p className="flex items-center gap-2">
              <Clock3 className="h-3.5 w-3.5 text-[var(--ld-muted)]" />
              {config.last_sync_at ? `Last event ${new Date(config.last_sync_at).toLocaleString()}` : "No events yet"}
            </p>
            <p className="flex items-center gap-2 text-[var(--ld-muted)]">
              <KeyRound className="h-3.5 w-3.5" />
              Runs under its own restricted identity, never a manager's.
            </p>
          </div>
        </LeadCard>
      </div>
    </div>
  );
}
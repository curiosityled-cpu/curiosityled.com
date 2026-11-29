import React, { useEffect, useState } from "react";
import { Building2, ShieldCheck } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MODE_HELP = {
  verified_email: "An exact single match of the Teams work email links automatically. Fast, but relies on the email being the same in both systems.",
  admin_managed:
    "Nothing links by itself. Every Teams account waits in the identity list until an administrator chooses the Curiosity Led person. Most control, most upkeep.",
  hybrid:
    "A clean single match links automatically; anything ambiguous, renamed, or unmatched waits for an administrator. Recommended.",
};

function buildForm(config) {
  return {
    microsoft_tenant_id: config?.microsoft_tenant_id || "",
    tenant_display_name: config?.tenant_display_name || "",
    status: config?.status || "pending_approval",
    identity_mode: config?.identity_mode || "hybrid",
    require_tenant_match: config?.require_tenant_match !== false,
    allowed_domains: (config?.allowed_domains || []).join(", "),
    rollout_stage: String(config?.rollout_stage || 1),
    sync_enabled: !!config?.sync_enabled,
    sync_direction: config?.sync_direction || "inbound",
    notes: config?.notes || "",
  };
}

export default function TenantSetupCard({ config, onSave, busy, canConfigure }) {
  const [form, setForm] = useState(() => buildForm(config));

  useEffect(() => {
    setForm(buildForm(config));
  }, [config]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    onSave?.({
      microsoft_tenant_id: form.microsoft_tenant_id.trim(),
      tenant_display_name: form.tenant_display_name.trim() || null,
      status: form.status,
      identity_mode: form.identity_mode,
      require_tenant_match: form.require_tenant_match,
      allowed_domains: form.allowed_domains
        .split(",")
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean),
      rollout_stage: Number(form.rollout_stage),
      sync_enabled: form.sync_enabled,
      sync_direction: form.sync_direction,
      notes: form.notes || null,
    });
  };

  return (
    <LeadCard>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]">
          <Building2 className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-bold text-[var(--ld-text)]">
            {config ? "Tenant connection" : "Connect your Microsoft tenant"}
          </h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            The organisation that approved Atreus. This decides which Teams activity is accepted at all — never what a
            person may do inside it.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="tenant-id">Microsoft tenant id</Label>
          <Input
            id="tenant-id"
            value={form.microsoft_tenant_id}
            onChange={(e) => set("microsoft_tenant_id", e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            className="mt-1 font-mono text-xs"
            disabled={!canConfigure}
          />
          <p className="mt-1 text-xs text-[var(--ld-muted)]">
            Found in Entra admin centre, or as the <span className="font-mono">tid</span> claim of the tenant's
            directory.
          </p>
        </div>

        <div>
          <Label htmlFor="tenant-name">Display name</Label>
          <Input
            id="tenant-name"
            value={form.tenant_display_name}
            onChange={(e) => set("tenant_display_name", e.target.value)}
            placeholder="Go Flat Bridge"
            className="mt-1"
            disabled={!canConfigure}
          />
        </div>

        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(v) => set("status", v)} disabled={!canConfigure}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending_approval">Pending approval</SelectItem>
              <SelectItem value="active">Active — Atreus may answer</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
              <SelectItem value="not_configured">Not configured</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Label>How Teams identities are matched</Label>
          <Select value={form.identity_mode} onValueChange={(v) => set("identity_mode", v)} disabled={!canConfigure}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hybrid">Email match, with administrator review</SelectItem>
              <SelectItem value="verified_email">Verified work email only</SelectItem>
              <SelectItem value="admin_managed">Administrator mapping only</SelectItem>
            </SelectContent>
          </Select>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">{MODE_HELP[form.identity_mode]}</p>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="domains">Allowed email domains</Label>
          <Input
            id="domains"
            value={form.allowed_domains}
            onChange={(e) => set("allowed_domains", e.target.value)}
            placeholder="gofaltbridge.com, gofaltbridge.co.uk"
            className="mt-1"
            disabled={!canConfigure}
          />
          <p className="mt-1 text-xs text-[var(--ld-muted)]">
            Comma separated. Leave empty to accept any address inside the tenant.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--ld-border)] px-3 py-2.5">
          <div>
            <p className="text-sm font-medium text-[var(--ld-text)]">Require tenant match</p>
            <p className="text-xs text-[var(--ld-muted)]">Refuse guests from other organisations.</p>
          </div>
          <Switch
            checked={!!form.require_tenant_match}
            onCheckedChange={(v) => set("require_tenant_match", v)}
            disabled={!canConfigure}
          />
        </div>

        <div>
          <Label>Rollout stage</Label>
          <Select value={form.rollout_stage} onValueChange={(v) => set("rollout_stage", v)} disabled={!canConfigure}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 · Identity and read-only</SelectItem>
              <SelectItem value="2">2 · Personal actions</SelectItem>
              <SelectItem value="3">3 · Manager and team actions</SelectItem>
              <SelectItem value="4">4 · Two-way synchronisation</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--ld-border)] px-3 py-2.5">
          <div>
            <p className="text-sm font-medium text-[var(--ld-text)]">Background sync</p>
            <p className="text-xs text-[var(--ld-muted)]">Outside systems, by category.</p>
          </div>
          <Switch
            checked={!!form.sync_enabled}
            onCheckedChange={(v) => set("sync_enabled", v)}
            disabled={!canConfigure}
          />
        </div>

        <div>
          <Label>Sync direction</Label>
          <Select value={form.sync_direction} onValueChange={(v) => set("sync_direction", v)} disabled={!canConfigure}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inbound">Inbound only</SelectItem>
              <SelectItem value="outbound">Outbound only</SelectItem>
              <SelectItem value="bidirectional">Two-way</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Input
            id="notes"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Who approved the connection, and when"
            className="mt-1"
            disabled={!canConfigure}
          />
        </div>
      </div>

      {canConfigure ? (
        <div className="mt-4 flex items-center justify-end gap-2">
          <span className="mr-auto inline-flex items-center gap-1 text-xs text-[var(--ld-muted)]">
            <ShieldCheck className="h-3.5 w-3.5" /> Changes are recorded against your name.
          </span>
          <Button onClick={submit} disabled={busy || !(form.microsoft_tenant_id || "").trim()}>
            {busy ? "Saving…" : config ? "Save changes" : "Connect tenant"}
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-[var(--ld-muted)]">
          Only an HR administrator or above can change these settings.
        </p>
      )}
    </LeadCard>
  );
}
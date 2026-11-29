import React, { useEffect, useState } from "react";
import { Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const BLANK = {
  system: "",
  category: "Learning completion",
  ownership: "external",
  direction: "inbound",
  outbound_url: "",
  outbound_token: "",
  enabled: true,
};

/**
 * Which outside systems are connected, and which side owns each category.
 * Ownership is the whole point: it decides who wins when the two disagree.
 */
export default function SyncSystemsCard({ config, onSave, onRotate, busy, canConfigure }) {
  const [rows, setRows] = useState([]);
  const [token, setToken] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRows(Array.isArray(config?.sync_systems) ? config.sync_systems : []);
  }, [config]);

  const patchRow = (index, key, value) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  const rotate = async () => {
    const result = await onRotate?.();
    if (result?.token) setToken(result.token);
  };

  return (
    <LeadCard>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[var(--ld-text)]">Systems and ownership</h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            One owner per category. If the outside system owns it, its value is written; if Curiosity Led owns it, a
            disagreement becomes a conflict for a person to settle.
          </p>
        </div>
        {canConfigure && (
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-none gap-1.5 text-xs"
            onClick={() => setRows((prev) => [...prev, { ...BLANK }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add system
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {rows.length === 0 && (
          <p className="rounded-lg border border-dashed border-[var(--ld-border)] px-4 py-6 text-center text-sm text-[var(--ld-muted)]">
            No systems connected. Synchronisation stays off until one is added and the tenant is set to stage 4.
          </p>
        )}

        {rows.map((row, index) => (
          <div key={index} className="rounded-lg border border-[var(--ld-border)] p-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                value={row.system || ""}
                onChange={(e) => patchRow(index, "system", e.target.value)}
                placeholder="Cornerstone LMS"
                disabled={!canConfigure}
              />
              <Input
                value={row.category || ""}
                onChange={(e) => patchRow(index, "category", e.target.value)}
                placeholder="Learning completion"
                disabled={!canConfigure}
              />
              <Select
                value={row.ownership || "external"}
                onValueChange={(v) => patchRow(index, "ownership", v)}
                disabled={!canConfigure}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="external">Outside system owns it</SelectItem>
                  <SelectItem value="local">Curiosity Led owns it</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={row.direction || "inbound"}
                onValueChange={(v) => patchRow(index, "direction", v)}
                disabled={!canConfigure}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inbound">Inbound</SelectItem>
                  <SelectItem value="outbound">Outbound</SelectItem>
                  <SelectItem value="bidirectional">Two-way</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={row.outbound_url || ""}
                onChange={(e) => patchRow(index, "outbound_url", e.target.value)}
                placeholder="https://lms.example.com/hooks/curiosity-led"
                className="flex-1 font-mono text-xs"
                disabled={!canConfigure}
              />
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--ld-muted)]">Enabled</span>
                <Switch
                  checked={row.enabled !== false}
                  onCheckedChange={(v) => patchRow(index, "enabled", v)}
                  disabled={!canConfigure}
                />
                {canConfigure && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-600"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={`Remove ${row.system || "system"}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                type="password"
                value={row.outbound_token || ""}
                onChange={(e) => patchRow(index, "outbound_token", e.target.value)}
                placeholder={
                  row.has_outbound_token
                    ? "Credential stored — leave blank to keep it"
                    : "Bearer token issued by this system"
                }
                className="flex-1 font-mono text-xs"
                disabled={!canConfigure}
              />
              <span className="text-xs text-[var(--ld-muted)]">
                {row.has_outbound_token ? "Credential stored" : "No credential yet"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {canConfigure && (
        <div className="mt-4 flex justify-end">
          <Button onClick={() => onSave?.(rows.filter((r) => r.system.trim()))} disabled={busy}>
            {busy ? "Saving…" : "Save systems"}
          </Button>
        </div>
      )}

      <div className="mt-5 border-t border-[var(--ld-border)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--ld-text)]">Inbound sync token</p>
            <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
              {config?.sync_token_issued_at
                ? `Issued ${new Date(config.sync_token_issued_at).toLocaleString()}`
                : "No token issued yet"}
              . Shown once, then only its hash is kept.
            </p>
          </div>
          {canConfigure && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={rotate} disabled={busy}>
              <KeyRound className="h-3.5 w-3.5" /> {token ? "Issue another" : "Issue token"}
            </Button>
          )}
        </div>

        {token && (
          <div className="mt-3 rounded-lg border border-[var(--ld-border)] bg-[var(--ld-panel)] p-3">
            <p className="text-xs font-semibold text-[var(--ld-text)]">
              Copy this now — it will not be shown again.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--ld-text)]">{token}</code>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => {
                  navigator.clipboard?.writeText(token);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </LeadCard>
  );
}
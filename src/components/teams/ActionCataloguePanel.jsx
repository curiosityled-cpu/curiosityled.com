import React, { useMemo, useState } from "react";
import { Eye, PencilLine, ShieldAlert } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const OPERATION_META = {
  read: { label: "Reads", icon: Eye, tone: "info" },
  write: { label: "Changes", icon: PencilLine, tone: "pending" },
  admin: { label: "Administration", icon: ShieldAlert, tone: "blocked" },
};

const CONFIRM_LABEL = {
  none: "No confirmation",
  inline: "Confirmed inside the conversation",
  confirm: "Explicit confirmation",
  typed: "Typed confirmation",
};

/**
 * The inventory. Every action Atreus can take is listed here with how it is
 * classified, whether it is live in Teams, and the rollout stage it belongs to.
 * Nothing is executable in Teams until it is enabled here.
 */
export default function ActionCataloguePanel({ actions = [], onToggle, busyKey }) {
  const [filter, setFilter] = useState("all");

  const counts = useMemo(
    () => ({
      all: actions.length,
      read: actions.filter((a) => a.operation === "read").length,
      write: actions.filter((a) => a.operation === "write").length,
      admin: actions.filter((a) => a.operation === "admin").length,
    }),
    [actions]
  );

  const visible = filter === "all" ? actions : actions.filter((a) => a.operation === filter);

  return (
    <LeadCard padded={false}>
      <div className="border-b border-[var(--ld-border)] px-5 py-4">
        <h2 className="text-base font-bold text-[var(--ld-text)]">What Atreus may do</h2>
        <p className="mt-1 text-sm text-[var(--ld-muted)]">
          Each action keeps the permission the person already holds in Curiosity Led. Turning one on never widens it.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["all", "read", "write", "admin"].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                filter === key
                  ? "border-[var(--ld-accent)] bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]"
                  : "border-[var(--ld-border)] text-[var(--ld-muted)] hover:text-[var(--ld-text)]"
              )}
            >
              {key === "all" ? "All" : OPERATION_META[key].label} · {counts[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[var(--ld-border)]">
        {visible.map((action) => {
          const meta = OPERATION_META[action.operation] || OPERATION_META.write;
          const Icon = meta.icon;
          return (
            <div key={action.key} className="flex items-start gap-3 px-5 py-3.5">
              <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-md bg-[var(--ld-panel)] text-[var(--ld-muted)]">
                <Icon className="h-3.5 w-3.5" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--ld-text)]">{action.label}</p>
                  <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                  {action.phase > 1 && (
                    <span className="text-[11px] font-medium text-[var(--ld-muted)]">Stage {action.phase}</span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
                  {action.category} · {action.scope === "self" ? "own record only" : action.scope === "team" ? "people they manage" : "whole organisation"} ·{" "}
                  {CONFIRM_LABEL[action.confirmation] || action.confirmation}
                  {!action.available && " · runs in the app, no Teams handler yet"}
                </p>
              </div>

              <div className="flex flex-none items-center gap-2 pt-0.5">
                <span className="hidden text-[11px] font-medium text-[var(--ld-muted)] sm:inline">
                  {!action.available ? "Not in Teams" : action.enabled ? "Live" : "Off"}
                </span>
                <Switch
                  checked={!!action.enabled}
                  disabled={busyKey === action.key || !action.available}
                  onCheckedChange={(next) => onToggle?.(action, next)}
                  aria-label={`${action.enabled ? "Disable" : "Enable"} ${action.label} in Teams`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </LeadCard>
  );
}
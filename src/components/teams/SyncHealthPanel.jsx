import React from "react";
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, TriangleAlert } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";
import { Button } from "@/components/ui/button";

const DIRECTION = {
  inbound: { label: "Inbound", icon: ArrowDownToLine },
  outbound: { label: "Outbound", icon: ArrowUpFromLine },
  bidirectional: { label: "Two-way", icon: ArrowLeftRight },
};

function SystemRow({ system }) {
  const dir = DIRECTION[system.direction] || DIRECTION.inbound;
  const DirIcon = dir.icon;
  return (
    <div className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-[var(--ld-text)]">{system.system}</p>
          <StatusPill tone={system.status === "healthy" ? "active" : "pending"}>
            {system.status === "healthy" ? "Healthy" : "Needs attention"}
          </StatusPill>
        </div>
        <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
          {system.category} ·{" "}
          {system.ownership === "external" ? "the outside system is authoritative" : "Curiosity Led is authoritative"}
        </p>
      </div>
      <div className="flex items-center gap-4 text-xs text-[var(--ld-muted)]">
        <span className="inline-flex items-center gap-1">
          <DirIcon className="h-3.5 w-3.5" /> {dir.label}
        </span>
        <span>
          <span className="font-semibold text-[var(--ld-text)]">{system.applied_24h}</span> applied
        </span>
        <span>
          <span className={system.failed_24h ? "font-semibold text-rose-700" : "font-semibold text-[var(--ld-text)]"}>
            {system.failed_24h}
          </span>{" "}
          failed
        </span>
      </div>
    </div>
  );
}

export default function SyncHealthPanel({ systems = [], conflicts = [], onResolve, busyId }) {
  return (
    <div className="space-y-4">
      <LeadCard padded={false}>
        <div className="border-b border-[var(--ld-border)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--ld-text)]">Connected systems</h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            Each category has one owner. A sync never overwrites the owner's value without an explicit rule.
          </p>
        </div>
        <div className="divide-y divide-[var(--ld-border)]">
          {systems.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-[var(--ld-muted)]">No systems connected yet.</p>
          )}
          {systems.map((system) => (
            <SystemRow key={`${system.system}-${system.category}`} system={system} />
          ))}
        </div>
      </LeadCard>

      <LeadCard padded={false}>
        <div className="flex items-start justify-between gap-4 border-b border-[var(--ld-border)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--ld-text)]">Conflicts needing a decision</h2>
            <p className="mt-1 text-sm text-[var(--ld-muted)]">
              Both values are kept. Nothing is silently overwritten.
            </p>
          </div>
          <StatusPill tone={conflicts.length ? "blocked" : "active"}>
            {conflicts.length ? `${conflicts.length} open` : "None"}
          </StatusPill>
        </div>

        <div className="divide-y divide-[var(--ld-border)]">
          {conflicts.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-[var(--ld-muted)]">No open conflicts.</p>
          )}
          {conflicts.map((conflict) => (
            <div key={conflict.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <TriangleAlert className="h-3.5 w-3.5 text-amber-600" />
                <p className="text-sm font-semibold text-[var(--ld-text)]">
                  {conflict.entity} · {conflict.field}
                </p>
                <StatusPill tone="pending">{conflict.system}</StatusPill>
              </div>
              <p className="mt-1 text-xs text-[var(--ld-muted)]">{conflict.person}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-[var(--ld-border)] bg-[var(--ld-panel)] px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ld-muted)]">
                    Curiosity Led
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--ld-text)]">{conflict.local_value}</p>
                </div>
                <div className="rounded-lg border border-[var(--ld-border)] bg-[var(--ld-panel)] px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ld-muted)]">
                    {conflict.system}
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--ld-text)]">{conflict.external_value}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={busyId === conflict.id}
                  onClick={() => onResolve?.(conflict, "keep_local")}
                >
                  Keep Curiosity Led
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={busyId === conflict.id}
                  onClick={() => onResolve?.(conflict, "keep_external")}
                >
                  Keep {conflict.system}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </LeadCard>
    </div>
  );
}
import React from "react";
import { Link2, UserRoundX, ListChecks, GitCompareArrows } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

const TILES = [
  { key: "linked", label: "Linked identities", hint: "Active Teams accounts", icon: Link2 },
  { key: "review", label: "Awaiting review", hint: "Ambiguous or unlinked", icon: UserRoundX },
  { key: "actions", label: "Enabled actions", hint: "Live in Teams today", icon: ListChecks },
  { key: "conflicts", label: "Sync conflicts", hint: "Need a decision", icon: GitCompareArrows },
];

export default function TeamsStatusStrip({ stats }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TILES.map((tile) => {
        const Icon = tile.icon;
        const value = stats?.[tile.key] ?? "—";
        return (
          <LeadCard key={tile.key} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
                  {tile.label}
                </p>
                <p className="mt-2 text-2xl font-extrabold leading-none text-[var(--ld-text)]">{value}</p>
                <p className="mt-1.5 text-xs text-[var(--ld-muted)]">{tile.hint}</p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]">
                <Icon className="h-4 w-4" />
              </span>
            </div>
          </LeadCard>
        );
      })}
    </div>
  );
}
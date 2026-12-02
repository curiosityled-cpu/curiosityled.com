/**
 * DataSourceStrip — where the numbers on screen come from today.
 *
 * Shown on the acts that depend on outside systems, so the board never has to
 * guess which parts are live and which are still being set up.
 */
import React from "react";
import { Database } from "lucide-react";
import SourceChip from "@/components/explore/board/SourceChip";
import { DATA_SOURCES } from "@/lib/exploreBoardDemo";

export default function DataSourceStrip() {
  return (
    <div className="mt-4 rounded-xl border border-[var(--ld-border)] bg-[var(--ld-surface)] px-4 py-3">
      <div className="mb-2 flex items-center gap-1.5">
        <Database className="h-3 w-3 text-[var(--ld-muted)]" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
          Where this data comes from today
        </p>
      </div>
      <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {DATA_SOURCES.map((source) => (
          <div key={source.name} className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11.5px] font-medium text-[var(--ld-text)]">{source.name}</p>
              <p className="text-[10.5px] leading-[1.4] text-[var(--ld-muted)]">{source.detail}</p>
            </div>
            <SourceChip status={source.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
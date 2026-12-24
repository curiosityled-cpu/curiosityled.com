import React, { useState } from "react";
import { Loader2, RefreshCw, Database, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import DemoCoverageMatrix from "./DemoCoverageMatrix";
import DemoPresetPicker from "./DemoPresetPicker";
import { FEATURE_GROUPS } from "@/lib/demoFeatures";

/**
 * One demonstration tenant, with the two things an operator needs before a
 * walkthrough: data that is actually there, and the card configuration the
 * story is being told with.
 */
export default function DemoTenantCard({ tenant, onSeed, onPresetChange, busy }) {
  const [localBusy, setLocalBusy] = useState(false);
  const counts = tenant?.counts || {};
  const items = FEATURE_GROUPS.flatMap((group) => group.items);
  const ready = items.filter((item) => (counts[item.entity] || 0) >= 3).length;
  const empty = items.filter((item) => counts[item.entity] === 0).length;

  const runSeed = async () => {
    setLocalBusy(true);
    try {
      await onSeed(tenant);
    } finally {
      setLocalBusy(false);
    }
  };

  const working = localBusy || busy;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground">{tenant.name}</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              {tenant.package || "package unset"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {tenant.slug} · {tenant.status || "status unknown"} ·{" "}
            <span className="font-medium text-foreground">{ready}</span> of {items.length} surfaces populated
            {empty > 0 ? `, ${empty} still empty` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {empty > 0 ? (
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          )}
          <Button variant="outline" size="sm" onClick={runSeed} disabled={working}>
            {working ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Seeding…
              </>
            ) : (
              <>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                {tenant.seeded_at ? "Refresh demo data" : "Seed demo data"}
              </>
            )}
          </Button>
        </div>
      </div>

      {tenant.seeded_at && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Database className="h-3 w-3" />
          Last seeded {new Date(tenant.seeded_at).toLocaleString()}
        </p>
      )}

      <div className="mt-4">
        <DemoPresetPicker
          value={tenant.preset_key || "full"}
          onChange={(key) => onPresetChange(tenant, key)}
          disabled={working}
        />
      </div>

      <div className="mt-5">
        <DemoCoverageMatrix counts={counts} loading={working} />
      </div>
    </section>
  );
}
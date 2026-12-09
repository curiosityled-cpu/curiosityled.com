import React, { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useHomebaseData from "./useHomebaseData";

function isoDaysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

function hours(value) {
  return Number(value || 0).toFixed(1);
}

/** Time & labor for the chosen window, one line per person per day. */
export default function HomebaseLaborTable({ locations = [] }) {
  const [from, setFrom] = useState(isoDaysAgo(29));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [locationUuid, setLocationUuid] = useState("");

  const params = useMemo(
    () => ({ from, to, location_uuid: locationUuid || undefined }),
    [from, to, locationUuid]
  );

  const { items, summary, total, loading, error, hasMore, loadMore } = useHomebaseData("labor", params);

  const locationOptions = useMemo(
    () => locations.filter((location) => location.uuid),
    [locations]
  );

  return (
    <div className="space-y-4">
      <LeadCard className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold">From</Label>
            <Input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold">To</Label>
            <Input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-8 w-40 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold">Location</Label>
            <select
              value={locationUuid}
              onChange={(event) => setLocationUuid(event.target.value)}
              className="h-8 rounded-md border border-[var(--ld-border)] bg-[var(--ld-surface)] px-2 text-xs text-[var(--ld-text)]"
            >
              <option value="">All locations</option>
              {locationOptions.map((location) => (
                <option key={location.uuid} value={location.uuid}>
                  {location.name || location.uuid}
                </option>
              ))}
            </select>
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { setFrom(isoDaysAgo(6)); setTo(new Date().toISOString().slice(0, 10)); }}>
              Last 7 days
            </Button>
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { setFrom(isoDaysAgo(29)); setTo(new Date().toISOString().slice(0, 10)); }}>
              Last 30 days
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total hours", hours(summary?.total_hours)],
            ["Regular", hours(summary?.regular_hours)],
            ["Overtime", hours(summary?.overtime_hours)],
            ["People with hours", summary?.employees ?? 0],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-[var(--ld-panel)] px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ld-muted)]">
                {label}
              </p>
              <p className="mt-0.5 text-lg font-bold text-[var(--ld-text)]">{value}</p>
            </div>
          ))}
        </div>
      </LeadCard>

      <LeadCard className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[var(--ld-text)]">Labor records</p>
          <p className="text-xs text-[var(--ld-muted)]">{total} in this window</p>
        </div>

        {loading && !items.length ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ld-muted)]" />
          </div>
        ) : error ? (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>
        ) : !items.length ? (
          <p className="py-10 text-center text-sm text-[var(--ld-muted)]">
            No labor records in this window. Run a sync, or widen the dates.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--ld-border)] text-[11px] uppercase tracking-[0.08em] text-[var(--ld-muted)]">
                  <th className="pb-2 pr-3 font-semibold">Date</th>
                  <th className="pb-2 pr-3 font-semibold">Team member</th>
                  <th className="pb-2 pr-3 font-semibold">Location</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Regular</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Overtime</th>
                  <th className="pb-2 text-right font-semibold">Worked</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--ld-border)]/60 last:border-0">
                    <td className="py-2.5 pr-3 text-[var(--ld-muted)]">{row.work_date}</td>
                    <td className="py-2.5 pr-3 font-medium text-[var(--ld-text)]">
                      {row.employee_name || "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--ld-muted)]">{row.location_name || "—"}</td>
                    <td className="py-2.5 pr-3 text-right text-[var(--ld-muted)]">
                      {hours(row.regular_hours)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-[var(--ld-muted)]">
                      {hours(row.overtime_hours)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[var(--ld-text)]">
                      {hours(row.total_hours)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {hasMore && (
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={loadMore} disabled={loading}>
            {loading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
            Load more
          </Button>
        )}
      </LeadCard>
    </div>
  );
}
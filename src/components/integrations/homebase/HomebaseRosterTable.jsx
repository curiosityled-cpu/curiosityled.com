import React, { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useHomebaseData from "./useHomebaseData";

const STATUS_STYLES = {
  active: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  inactive: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

function nameOf(row) {
  return row.full_name || [row.first_name, row.last_name].filter(Boolean).join(" ") || "Unnamed";
}

/** The client's Homebase roster, as it was at the last successful sync. */
export default function HomebaseRosterTable() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { items, total, loading, error, hasMore, loadMore } = useHomebaseData("roster", { search });

  return (
    <LeadCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--ld-text)]">Employee roster</p>
          <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
            {total} {total === 1 ? "person" : "people"} from Homebase
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ld-muted)]" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name"
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {loading && !items.length ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--ld-muted)]" />
        </div>
      ) : error ? (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>
      ) : !items.length ? (
        <p className="py-10 text-center text-sm text-[var(--ld-muted)]">
          {search
            ? "Nobody matches that search."
            : "No roster yet. Run a sync to bring the roster in from Homebase."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ld-border)] text-[11px] uppercase tracking-[0.08em] text-[var(--ld-muted)]">
                <th className="pb-2 pr-3 font-semibold">Name</th>
                <th className="pb-2 pr-3 font-semibold">Role</th>
                <th className="pb-2 pr-3 font-semibold">Location</th>
                <th className="pb-2 pr-3 font-semibold">Type</th>
                <th className="pb-2 pr-3 font-semibold">Status</th>
                <th className="pb-2 font-semibold">Hired</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id} className="border-b border-[var(--ld-border)]/60 last:border-0">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-[var(--ld-text)]">{nameOf(row)}</p>
                    {row.email && <p className="text-[11px] text-[var(--ld-muted)]">{row.email}</p>}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--ld-muted)]">{row.role_title || "—"}</td>
                  <td className="py-2.5 pr-3 text-[var(--ld-muted)]">{row.location_name || "—"}</td>
                  <td className="py-2.5 pr-3 text-[var(--ld-muted)]">{row.employment_type || "—"}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        STATUS_STYLES[row.status] || STATUS_STYLES.inactive
                      }`}
                    >
                      {row.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="py-2.5 text-[var(--ld-muted)]">{row.hire_date || "—"}</td>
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
  );
}
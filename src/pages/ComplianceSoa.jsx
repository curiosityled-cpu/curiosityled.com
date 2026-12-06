import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, Search, Table2, ChevronDown, RefreshCw } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import { TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";
import { ISO_ANNEX_A, ISO_CLAUSES, ISO_THEMES } from "@/lib/compliance/frameworks";

const ORDER = new Map(
  [...ISO_CLAUSES.map((c, i) => [c.ref, i]), ...ISO_ANNEX_A.map((c, i) => [c.ref, ISO_CLAUSES.length + i])]
);

const APPLICABLE_OPTIONS = [
  { value: "undetermined", label: "Undetermined" },
  { value: "applicable", label: "Applicable" },
  { value: "not_applicable", label: "Not applicable" },
];

const IMPLEMENTATION_OPTIONS = [
  { value: "not_started", label: "Not started" },
  { value: "in_design", label: "In design" },
  { value: "implemented", label: "Implemented" },
  { value: "operating", label: "Operating" },
  { value: "verified", label: "Verified" },
];

function SoaBody() {
  const [entries, setEntries] = useState([]);
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState("");
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    setLoading(true);
    const [soaResult, controlResult] = await Promise.all([
      base44.entities.ComplianceSoaEntry.list({ sort: "display_order", limit: 500 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    const sorted = (soaResult?.items || []).slice().sort(
      (a, b) => (ORDER.get(a.annex_ref) ?? 999) - (ORDER.get(b.annex_ref) ?? 999)
    );
    setEntries(sorted);
    setControls(controlResult?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const controlGroups = useMemo(
    () => [
      {
        label: "Control register",
        options: controls.map((c) => ({
          value: c.control_ref,
          label: `${c.control_ref} — ${c.title}`,
          chipLabel: c.control_ref,
        })),
      },
    ],
    [controls]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (theme && entry.theme !== theme) return false;
      if (!term) return true;
      return `${entry.annex_ref} ${entry.title} ${entry.justification || ""}`.toLowerCase().includes(term);
    });
  }, [entries, search, theme]);

  const counts = useMemo(() => {
    const decided = entries.filter((e) => e.applicable && e.applicable !== "undetermined").length;
    const applicable = entries.filter((e) => e.applicable === "applicable").length;
    const excluded = entries.filter((e) => e.applicable === "not_applicable").length;
    return { total: entries.length, decided, applicable, excluded };
  }, [entries]);

  const persist = async (entry, patch) => {
    const next = { ...entry, ...patch };
    setEntries((prev) => prev.map((item) => (item.id === entry.id ? next : item)));
    try {
      await base44.entities.ComplianceSoaEntry.update(entry.id, {
        applicable: next.applicable,
        justification: next.justification || "",
        implementation_status: next.implementation_status,
        control_refs: next.control_refs || [],
        owner_email: next.owner_email || "",
      });
    } catch (err) {
      toast.error(err?.message || "That change could not be saved.");
      await load();
    }
  };

  const restoreMissing = async () => {
    const existing = new Set(entries.map((entry) => entry.annex_ref));
    const missing = [
      ...ISO_CLAUSES.map((clause, index) => ({
        annex_ref: clause.ref,
        theme: "management_system",
        title: clause.title,
        applicable: "undetermined",
        implementation_status: "not_started",
        display_order: index,
      })),
      ...ISO_ANNEX_A.map((control, index) => ({
        annex_ref: control.ref,
        theme: control.theme,
        title: control.title,
        applicable: "undetermined",
        implementation_status: "not_started",
        display_order: ISO_CLAUSES.length + index,
      })),
    ].filter((entry) => !existing.has(entry.annex_ref));

    if (missing.length === 0) {
      toast.success("Every Annex A control and clause already has a line");
      return;
    }
    setBusy(true);
    try {
      await base44.entities.ComplianceSoaEntry.bulkCreate(missing);
      toast.success(`${missing.length} lines added`);
      await load();
    } catch (err) {
      toast.error(err?.message || "The missing lines could not be added.");
    } finally {
      setBusy(false);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((entry) => {
      const key = entry.theme || "organizational";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(entry);
    });
    return ISO_THEMES.filter((t) => map.has(t.key)).map((t) => ({ ...t, rows: map.get(t.key) }));
  }, [filtered]);

  return (
    <ComplianceShell
      title="Statement of Applicability"
      subtitle="Every Annex A control and management-system clause, with a decision on whether it applies and why. An undetermined line is a decision not yet taken."
      action={
        <Button variant="outline" onClick={restoreMissing} disabled={busy || loading}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1.5 h-4 w-4" />}
          Restore standard lines
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, control or justification…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
          options={ISO_THEMES.map((t) => ({ value: t.key, label: t.label }))}
          placeholder="All parts of the standard"
          className="w-auto min-w-[190px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {counts.total} lines · {counts.decided} decided · {counts.applicable} applicable ·{" "}
        {counts.excluded} excluded · {counts.total - counts.decided} still undetermined
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <Table2 className="mx-auto mb-3 h-6 w-6 text-gray-400" />
          <p className="text-[14px] font-semibold text-gray-900">The Statement has not been started</p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-gray-500">
            Load the 93 Annex A controls and the 23 management-system clauses, then record a decision
            on each one.
          </p>
          <Button onClick={restoreMissing} disabled={busy} className="mt-4 bg-[#0202ff] hover:bg-[#0101dd]">
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Load the standard
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div key={group.key} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="flex items-baseline justify-between gap-2 border-b border-gray-100 bg-gray-50/70 px-4 py-2">
                <h3 className="text-[12.5px] font-bold text-gray-900">{group.label}</h3>
                <span className="text-[11px] text-gray-500">{group.rows.length} lines</span>
              </div>

              {group.rows.map((entry) => {
                const isOpen = expanded === entry.id;
                return (
                  <div key={entry.id} className="border-b border-gray-100 last:border-0">
                    <button
                      onClick={() => setExpanded(isOpen ? null : entry.id)}
                      className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-gray-50"
                    >
                      <span className="w-14 flex-shrink-0 text-[11px] font-bold tabular-nums text-gray-400">
                        {entry.annex_ref}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-medium leading-snug text-gray-900">
                          {entry.title}
                        </span>
                        {(entry.control_refs || []).length > 0 && (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {entry.control_refs.slice(0, 6).map((ref) => (
                              <span
                                key={ref}
                                className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600"
                              >
                                {ref}
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                      <StatusPill value={entry.applicable} />
                      <ChevronDown
                        className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="space-y-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 sm:pl-[4.5rem]">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">
                              Does it apply?
                            </span>
                            <SelectInput
                              value={entry.applicable || "undetermined"}
                              onChange={(event) => persist(entry, { applicable: event.target.value })}
                              options={APPLICABLE_OPTIONS}
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">
                              Implementation
                            </span>
                            <SelectInput
                              value={entry.implementation_status || "not_started"}
                              onChange={(event) =>
                                persist(entry, { implementation_status: event.target.value })
                              }
                              options={IMPLEMENTATION_OPTIONS}
                            />
                          </label>
                        </div>

                        <label className="block">
                          <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">
                            Justification
                          </span>
                          <TextArea
                            rows={2}
                            defaultValue={entry.justification || ""}
                            onBlur={(event) => {
                              if (event.target.value !== (entry.justification || "")) {
                                persist(entry, { justification: event.target.value });
                              }
                            }}
                            placeholder={
                              entry.applicable === "not_applicable"
                                ? "Why is this control excluded? An exclusion without a reason is not defensible."
                                : "Why does this apply, and what covers it?"
                            }
                          />
                        </label>

                        <div className="block">
                          <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">
                            Controls that implement it
                          </span>
                          <RefPicker
                            value={entry.control_refs || []}
                            onChange={(value) => persist(entry, { control_refs: value })}
                            groups={controlGroups}
                            placeholder="Link a control…"
                          />
                        </div>

                        <label className="block">
                          <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">Owner</span>
                          <TextInput
                            defaultValue={entry.owner_email || ""}
                            onBlur={(event) => {
                              if (event.target.value !== (entry.owner_email || "")) {
                                persist(entry, { owner_email: event.target.value });
                              }
                            }}
                            placeholder="name@company.com"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </ComplianceShell>
  );
}

export default function ComplianceSoa() {
  return (
    <ComplianceGate>
      <SoaBody />
    </ComplianceGate>
  );
}
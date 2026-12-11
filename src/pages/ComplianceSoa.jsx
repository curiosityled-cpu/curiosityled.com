import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, Search, Table2, ChevronDown, RefreshCw } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import { TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";
import { SOA_STANDARDS } from "@/lib/compliance/frameworks";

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

const standardOf = (id) => SOA_STANDARDS.find((s) => s.id === id) || SOA_STANDARDS[0];

function SoaBody() {
  const [entries, setEntries] = useState([]);
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [framework, setFramework] = useState("iso27001");
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState("");
  const [expanded, setExpanded] = useState(null);

  const standard = standardOf(framework);

  const load = async () => {
    setLoading(true);
    const [soaResult, controlResult] = await Promise.all([
      base44.entities.ComplianceSoaEntry.list({ sort: "display_order", limit: 500 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    setEntries(soaResult?.items || []);
    setControls(controlResult?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // A line saved before the framework field existed belongs to ISO/IEC 27001.
  const scoped = useMemo(
    () => entries.filter((entry) => (entry.framework || "iso27001") === framework),
    [entries, framework]
  );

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
    return scoped.filter((entry) => {
      if (theme && entry.theme !== theme) return false;
      if (!term) return true;
      return `${entry.annex_ref} ${entry.title} ${entry.justification || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [scoped, search, theme]);

  const counts = useMemo(() => {
    const decided = scoped.filter((e) => e.applicable && e.applicable !== "undetermined").length;
    const applicable = scoped.filter((e) => e.applicable === "applicable").length;
    const excluded = scoped.filter((e) => e.applicable === "not_applicable").length;
    return { total: scoped.length, decided, applicable, excluded };
  }, [scoped]);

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
    const existing = new Set(scoped.map((entry) => entry.annex_ref));
    const missing = [
      ...standard.clauses.map((clause, index) => ({
        framework,
        annex_ref: clause.ref,
        theme: "management_system",
        title: clause.title,
        applicable: "undetermined",
        implementation_status: "not_started",
        display_order: index,
      })),
      ...standard.annex.map((control, index) => ({
        framework,
        annex_ref: control.ref,
        theme: control.theme,
        title: control.title,
        applicable: "undetermined",
        implementation_status: "not_started",
        display_order: standard.clauses.length + index,
      })),
    ].filter((entry) => !existing.has(entry.annex_ref));

    if (missing.length === 0) {
      toast.success("Every clause and Annex A control already has a line");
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

  const switchFramework = (id) => {
    setFramework(id);
    setTheme("");
    setExpanded(null);
  };

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((entry) => {
      const key = entry.theme || standard.themes[0].key;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(entry);
    });
    return standard.themes
      .filter((t) => map.has(t.key))
      .map((t) => ({ ...t, rows: map.get(t.key) }));
  }, [filtered, standard]);

  return (
    <ComplianceShell
      title="Statement of Applicability"
      subtitle="Every Annex A control and management-system clause of the standard you are working on, with a decision on whether it applies and why. An undetermined line is a decision not yet taken."
      action={
        <Button variant="outline" onClick={restoreMissing} disabled={busy || loading}>
          {busy ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-1.5 h-4 w-4" />
          )}
          Restore standard lines
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {SOA_STANDARDS.map((option) => {
          const active = option.id === framework;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => switchFramework(option.id)}
              className={
                active
                  ? "rounded-lg border border-[#0202ff] bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white"
                  : "rounded-lg border border-gray-300 px-3 py-1.5 text-[12px] font-semibold text-gray-600 hover:border-gray-400"
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>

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
          options={standard.themes.map((t) => ({ value: t.key, label: t.label }))}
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
      ) : scoped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <Table2 className="mx-auto mb-3 h-6 w-6 text-gray-400" />
          <p className="text-[14px] font-semibold text-gray-900">
            The {standard.short} Statement has not been started
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-gray-500">
            Load {standard.blurb} Then record a decision on each one.
          </p>
          <Button
            onClick={restoreMissing}
            disabled={busy}
            className="mt-4 bg-[#0202ff] hover:bg-[#0101dd]"
          >
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Load the standard
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
            >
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
                        className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-gray-400 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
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
                              onChange={(event) =>
                                persist(entry, { applicable: event.target.value })
                              }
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
                          <span className="mb-1 block text-[11.5px] font-semibold text-gray-700">
                            Owner
                          </span>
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
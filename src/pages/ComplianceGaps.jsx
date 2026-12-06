import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, ListChecks } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";
import { GAP_SEVERITIES } from "@/lib/compliance/frameworks";

const SOURCES = [
  { value: "control_register", label: "Control register review" },
  { value: "evidence_review", label: "Evidence review" },
  { value: "risk_assessment", label: "Risk assessment" },
  { value: "audit_request", label: "Auditor request" },
  { value: "framework_mapping", label: "Framework mapping" },
];

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "blocked", label: "Blocked" },
  { value: "resolved", label: "Resolved" },
  { value: "accepted", label: "Accepted" },
];

const BLANK = {
  gap_ref: "",
  title: "",
  description: "",
  severity: "medium",
  source: "control_register",
  control_refs: [],
  owner_email: "",
  status: "open",
  due_date: "",
  resolution_note: "",
};

function GapsBody() {
  const [items, setItems] = useState([]);
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState("");

  const load = async () => {
    setLoading(true);
    const [gapResult, controlResult] = await Promise.all([
      base44.entities.ComplianceGap.list({ sort: "-created_date", limit: 300 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    setItems(gapResult?.items || []);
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
    return items.filter((item) => {
      if (severity && item.severity !== severity) return false;
      if (status && item.status !== status) return false;
      if (!term) return true;
      return `${item.gap_ref || ""} ${item.title} ${item.owner_email || ""}`.toLowerCase().includes(term);
    });
  }, [items, search, severity, status]);

  const openNew = () => {
    setEditing(null);
    setForm(BLANK);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ ...BLANK, ...item });
    setFormError("");
    setOpen(true);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.title.trim()) {
      setFormError("A gap needs a title.");
      return;
    }
    if ((form.status === "resolved" || form.status === "accepted") && !form.resolution_note?.trim()) {
      setFormError("Record what was done, or why the risk was accepted, before closing the gap.");
      return;
    }
    setSaving(true);
    const closing = form.status === "resolved" || form.status === "accepted";
    const payload = {
      gap_ref: form.gap_ref.trim(),
      title: form.title.trim(),
      description: form.description,
      severity: form.severity,
      source: form.source,
      control_refs: form.control_refs || [],
      owner_email: form.owner_email,
      status: form.status,
      due_date: form.due_date || undefined,
      resolution_note: form.resolution_note,
      resolved_at: closing ? editing?.resolved_at || new Date().toISOString() : undefined,
    };
    try {
      if (editing) {
        await base44.entities.ComplianceGap.update(editing.id, payload);
        toast.success("Gap updated");
      } else {
        await base44.entities.ComplianceGap.create(payload);
        toast.success("Gap recorded");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The gap could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete ${editing.gap_ref || editing.title}? A resolved gap is usually worth keeping.`)) return;
    setSaving(true);
    try {
      await base44.entities.ComplianceGap.delete(editing.id);
      toast.success("Gap deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The gap could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  const openCount = items.filter((item) => !["resolved", "accepted"].includes(item.status)).length;
  const criticalOpen = items.filter(
    (item) => item.severity === "critical" && !["resolved", "accepted"].includes(item.status)
  ).length;

  return (
    <ComplianceShell
      title="Gap tracker"
      subtitle="Where the file falls short of what a framework requires. A gap is never quietly closed: resolving it records what was done, and accepting it records that the decision was taken."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          Record gap
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search gaps…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={severity}
          onChange={(event) => setSeverity(event.target.value)}
          options={GAP_SEVERITIES}
          placeholder="Any severity"
          className="w-auto min-w-[150px]"
        />
        <SelectInput
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={STATUSES}
          placeholder="Any status"
          className="w-auto min-w-[150px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {items.length} gaps recorded · {openCount} still open
        {criticalOpen > 0 ? ` · ${criticalOpen} critical` : ""}
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={items.length ? "No gaps match" : "No gaps recorded"}
          description={
            items.length
              ? "Clear the search or filters."
              : "Start from the control register: anything marked not started or in design is a gap, and naming it is the first step to closing it."
          }
          action={
            <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
              <Plus className="mr-1.5 h-4 w-4" />
              Record gap
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => openEdit(item)}
              className="block w-full border-b border-gray-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-gray-50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[11px] font-bold tabular-nums text-gray-400">
                      {item.gap_ref || "—"}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-900">{item.title}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-gray-500">
                    {item.owner_email || "no owner named"}
                    {item.due_date ? ` · due ${item.due_date}` : ""}
                    {(item.control_refs || []).length > 0
                      ? ` · ${(item.control_refs || []).join(", ")}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  <StatusPill value={item.severity} />
                  <StatusPill value={item.status} />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? editing.gap_ref || editing.title : "Record a gap"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.gap_ref}
                onChange={(e) => setField("gap_ref", e.target.value)}
                placeholder="GAP-07"
              />
            </Field>
            <Field label="Severity">
              <SelectInput
                value={form.severity}
                onChange={(e) => setField("severity", e.target.value)}
                options={GAP_SEVERITIES}
              />
            </Field>
            <Field label="Title" className="sm:col-span-2">
              <TextInput value={form.title} onChange={(e) => setField("title", e.target.value)} />
            </Field>
            <Field label="What is missing" className="sm:col-span-2">
              <TextArea rows={3} value={form.description} onChange={(e) => setField("description", e.target.value)} />
            </Field>
            <Field label="Found during">
              <SelectInput
                value={form.source}
                onChange={(e) => setField("source", e.target.value)}
                options={SOURCES}
              />
            </Field>
            <Field label="Status">
              <SelectInput
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                options={STATUSES}
              />
            </Field>
            <Field label="Owner">
              <TextInput
                value={form.owner_email}
                onChange={(e) => setField("owner_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Due date">
              <TextInput
                type="date"
                value={form.due_date || ""}
                onChange={(e) => setField("due_date", e.target.value)}
              />
            </Field>
            <Field label="Affected controls" className="sm:col-span-2">
              <RefPicker
                value={form.control_refs || []}
                onChange={(value) => setField("control_refs", value)}
                groups={controlGroups}
                placeholder="Link a control…"
              />
            </Field>
            <Field
              label="Resolution note"
              className="sm:col-span-2"
              hint="Required before a gap can be marked resolved or accepted."
            >
              <TextArea
                rows={3}
                value={form.resolution_note}
                onChange={(e) => setField("resolution_note", e.target.value)}
                placeholder="What was actually done, or why the risk was accepted."
              />
            </Field>
          </div>

          {formError && <p className="mt-3 text-[12.5px] font-medium text-rose-600">{formError}</p>}

          <DialogFooter className="mt-4 flex items-center justify-between gap-2 sm:justify-between">
            {editing ? (
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                className="text-[12px] font-semibold text-gray-500 hover:text-rose-600 disabled:opacity-50"
              >
                Delete gap
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={save} disabled={saving} className="bg-[#0202ff] hover:bg-[#0101dd]">
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ComplianceShell>
  );
}

export default function ComplianceGaps() {
  return (
    <ComplianceGate>
      <GapsBody />
    </ComplianceGate>
  );
}
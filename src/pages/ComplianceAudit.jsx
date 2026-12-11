import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, ClipboardList } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";

const FRAMEWORKS = [
  { value: "soc2", label: "SOC 2" },
  { value: "iso27001", label: "ISO/IEC 27001" },
  { value: "iso42001", label: "ISO/IEC 42001" },
  { value: "both", label: "SOC 2 and ISO/IEC 27001" },
  { value: "all", label: "All frameworks" },
];

const STATUSES = [
  { value: "outstanding", label: "Outstanding" },
  { value: "in_progress", label: "In progress" },
  { value: "provided", label: "Provided" },
  { value: "accepted", label: "Accepted by auditor" },
  { value: "not_applicable", label: "Not applicable" },
];

const BLANK = {
  request_ref: "",
  title: "",
  description: "",
  framework: "both",
  requested_by: "",
  requested_at: "",
  due_date: "",
  status: "outstanding",
  control_refs: [],
  evidence_refs: [],
  owner_email: "",
  notes: "",
};

function AuditBody() {
  const [items, setItems] = useState([]);
  const [controls, setControls] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState("");

  const load = async () => {
    setLoading(true);
    const [requestResult, controlResult, evidenceResult] = await Promise.all([
      base44.entities.ComplianceAuditRequest.list({ sort: "request_ref", limit: 300 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
      base44.entities.ComplianceEvidence.list({ sort: "-created_date", limit: 500 }),
    ]);
    setItems(requestResult?.items || []);
    setControls(controlResult?.items || []);
    setEvidence(evidenceResult?.items || []);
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

  const evidenceGroups = useMemo(
    () => [
      {
        label: "Evidence index",
        options: evidence.map((item) => ({
          value: item.evidence_ref || item.id,
          label: `${item.evidence_ref || "—"} — ${item.title}`,
          chipLabel: item.evidence_ref || "item",
        })),
      },
    ],
    [evidence]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (status && item.status !== status) return false;
      if (!term) return true;
      return `${item.request_ref || ""} ${item.title} ${item.requested_by || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [items, search, status]);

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
      setFormError("A request needs a title.");
      return;
    }
    setSaving(true);
    const payload = {
      request_ref: form.request_ref.trim(),
      title: form.title.trim(),
      description: form.description,
      framework: form.framework,
      requested_by: form.requested_by,
      requested_at: form.requested_at || undefined,
      due_date: form.due_date || undefined,
      status: form.status,
      control_refs: form.control_refs || [],
      evidence_refs: form.evidence_refs || [],
      owner_email: form.owner_email,
      notes: form.notes,
    };
    try {
      if (editing) {
        await base44.entities.ComplianceAuditRequest.update(editing.id, payload);
        toast.success("Request updated");
      } else {
        await base44.entities.ComplianceAuditRequest.create(payload);
        toast.success("Request recorded");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The request could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete ${editing.request_ref || editing.title}?`)) return;
    setSaving(true);
    try {
      await base44.entities.ComplianceAuditRequest.delete(editing.id);
      toast.success("Request deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The request could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  const outstanding = items.filter((item) =>
    ["outstanding", "in_progress"].includes(item.status)
  ).length;
  const accepted = items.filter((item) => item.status === "accepted").length;

  return (
    <ComplianceShell
      title="Auditor requests"
      subtitle="What the auditor asked for, what was handed over, and whether they accepted it. Provided is not the same as accepted."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          Add request
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search requests…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={STATUSES}
          placeholder="Any status"
          className="w-auto min-w-[160px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {items.length} requests · {outstanding} outstanding · {accepted} accepted
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={items.length ? "No requests match" : "No auditor requests yet"}
          description={
            items.length
              ? "Clear the search or status filter."
              : "Record the request list as soon as an auditor sends it, so every item has an owner and a due date before fieldwork starts."
          }
          action={
            <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
              <Plus className="mr-1.5 h-4 w-4" />
              Add request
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
                      {item.request_ref || "—"}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-900">{item.title}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-gray-500">
                    {item.requested_by || "no auditor named"}
                    {item.due_date ? ` · due ${item.due_date}` : ""}
                    {(item.evidence_refs || []).length > 0
                      ? ` · ${(item.evidence_refs || []).length} evidence items`
                      : " · nothing attached"}
                  </p>
                </div>
                <StatusPill value={item.status} />
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? editing.request_ref || editing.title : "New auditor request"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.request_ref}
                onChange={(e) => setField("request_ref", e.target.value)}
                placeholder="REQ-12"
              />
            </Field>
            <Field label="Framework">
              <SelectInput
                value={form.framework}
                onChange={(e) => setField("framework", e.target.value)}
                options={FRAMEWORKS}
              />
            </Field>
            <Field label="What was asked for" className="sm:col-span-2">
              <TextInput value={form.title} onChange={(e) => setField("title", e.target.value)} />
            </Field>
            <Field label="Scope of the request" className="sm:col-span-2">
              <TextArea rows={2} value={form.description} onChange={(e) => setField("description", e.target.value)} />
            </Field>
            <Field label="Requested by">
              <TextInput
                value={form.requested_by}
                onChange={(e) => setField("requested_by", e.target.value)}
                placeholder="Auditor or firm"
              />
            </Field>
            <Field label="Status">
              <SelectInput
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                options={STATUSES}
              />
            </Field>
            <Field label="Requested on">
              <TextInput
                type="date"
                value={form.requested_at || ""}
                onChange={(e) => setField("requested_at", e.target.value)}
              />
            </Field>
            <Field label="Due date">
              <TextInput
                type="date"
                value={form.due_date || ""}
                onChange={(e) => setField("due_date", e.target.value)}
              />
            </Field>
            <Field label="Owner">
              <TextInput
                value={form.owner_email}
                onChange={(e) => setField("owner_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Controls in scope" className="sm:col-span-2">
              <RefPicker
                value={form.control_refs || []}
                onChange={(value) => setField("control_refs", value)}
                groups={controlGroups}
                placeholder="Link a control…"
              />
            </Field>
            <Field label="Evidence handed over" className="sm:col-span-2">
              <RefPicker
                value={form.evidence_refs || []}
                onChange={(value) => setField("evidence_refs", value)}
                groups={evidenceGroups}
                placeholder="Attach evidence…"
              />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <TextArea rows={2} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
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
                Delete request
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

export default function ComplianceAudit() {
  return (
    <ComplianceGate>
      <AuditBody />
    </ComplianceGate>
  );
}
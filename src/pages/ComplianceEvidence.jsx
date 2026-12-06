import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, FolderCheck, Paperclip, ExternalLink, Upload } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";
import {
  EVIDENCE_TYPES, EVIDENCE_SOURCES, EVIDENCE_VERIFICATION,
} from "@/lib/compliance/frameworks";
import { isStale } from "@/lib/compliance/readiness";

const ACCESS_LEVELS = [
  { value: "internal", label: "Internal" },
  { value: "restricted", label: "Restricted" },
  { value: "confidential", label: "Confidential" },
];

const typeLabel = (value) => EVIDENCE_TYPES.find((t) => t.value === value)?.label || value;
const sourceLabel = (value) => EVIDENCE_SOURCES.find((s) => s.value === value)?.label || value;

const BLANK = {
  evidence_ref: "",
  title: "",
  control_refs: [],
  evidence_type: "operating_record",
  source: "app",
  period_start: "",
  period_end: "",
  collected_at: "",
  owner_email: "",
  location: "",
  file_uri: "",
  external_url: "",
  retention_until: "",
  access_restriction: "internal",
  verification_status: "unverified",
  notes: "",
};

function EvidenceBody() {
  const [items, setItems] = useState([]);
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [verification, setVerification] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState("");

  const load = async () => {
    setLoading(true);
    const [evidenceResult, controlResult] = await Promise.all([
      base44.entities.ComplianceEvidence.list({ sort: "-created_date", limit: 500 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    setItems(evidenceResult?.items || []);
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
      if (source && item.source !== source) return false;
      if (verification && item.verification_status !== verification) return false;
      if (!term) return true;
      return `${item.evidence_ref || ""} ${item.title} ${(item.control_refs || []).join(" ")}`
        .toLowerCase()
        .includes(term);
    });
  }, [items, search, source, verification]);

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

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setField("file_uri", file_uri);
      toast.success("File attached (stored privately)");
    } catch (err) {
      toast.error(err?.message || "The file could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const openFile = async (fileUri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri });
      window.open(signed_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err?.message || "The file could not be opened.");
    }
  };

  const save = async () => {
    if (!form.title.trim()) {
      setFormError("Evidence needs a title.");
      return;
    }
    setSaving(true);
    const becameVerified = form.verification_status === "verified";
    const payload = {
      evidence_ref: form.evidence_ref.trim(),
      title: form.title.trim(),
      control_refs: form.control_refs || [],
      evidence_type: form.evidence_type,
      source: form.source,
      period_start: form.period_start || undefined,
      period_end: form.period_end || undefined,
      collected_at: form.collected_at || undefined,
      owner_email: form.owner_email,
      location: form.location,
      file_uri: form.file_uri || undefined,
      external_url: form.external_url || undefined,
      retention_until: form.retention_until || undefined,
      access_restriction: form.access_restriction,
      verification_status: form.verification_status,
      verified_by_email: becameVerified ? editing?.verified_by_email || form.owner_email : undefined,
      verified_at: becameVerified ? editing?.verified_at || new Date().toISOString() : undefined,
      notes: form.notes,
    };
    try {
      if (editing) {
        await base44.entities.ComplianceEvidence.update(editing.id, payload);
        toast.success("Evidence updated");
      } else {
        await base44.entities.ComplianceEvidence.create(payload);
        toast.success("Evidence recorded");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The evidence could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete "${editing.title}" from the index?`)) return;
    setSaving(true);
    try {
      await base44.entities.ComplianceEvidence.delete(editing.id);
      toast.success("Evidence deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The evidence could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  const verifiedCount = items.filter((item) => item.verification_status === "verified").length;
  const staleCount = items.filter(
    (item) => item.verification_status !== "verified" && isStale(item.period_end || item.collected_at, 365)
  ).length;

  return (
    <ComplianceShell
      title="Evidence index"
      subtitle="What proves each control operated, which organisation produced it, and whether anyone has actually checked it."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          Add evidence
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search evidence…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={source}
          onChange={(event) => setSource(event.target.value)}
          options={EVIDENCE_SOURCES}
          placeholder="Any source"
          className="w-auto min-w-[160px]"
        />
        <SelectInput
          value={verification}
          onChange={(event) => setVerification(event.target.value)}
          options={EVIDENCE_VERIFICATION}
          placeholder="Any verification"
          className="w-auto min-w-[150px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {items.length} items · {verifiedCount} verified
        {staleCount > 0 ? ` · ${staleCount} unverified and out of date` : ""}
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderCheck}
          title={items.length ? "No evidence matches" : "No evidence recorded"}
          description={
            items.length
              ? "Clear the search or filters."
              : "Record what already exists — a scan result, an approval trail, a configuration export — and mark it unverified until someone has checked it."
          }
          action={
            <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
              <Plus className="mr-1.5 h-4 w-4" />
              Add evidence
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {filtered.map((item) => {
            const stale = item.verification_status !== "verified" && isStale(item.period_end || item.collected_at, 365);
            return (
              <button
                key={item.id}
                onClick={() => openEdit(item)}
                className="block w-full border-b border-gray-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[11px] font-bold tabular-nums text-gray-400">
                        {item.evidence_ref || "—"}
                      </span>
                      <span className="text-[13px] font-semibold text-gray-900">{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-gray-500">
                      {typeLabel(item.evidence_type)} · {sourceLabel(item.source)}
                      {item.period_end ? ` · to ${item.period_end}` : ""}
                      {item.file_uri ? " · file attached" : ""}
                    </p>
                    {(item.control_refs || []).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.control_refs.slice(0, 8).map((ref) => (
                          <span
                            key={ref}
                            className="rounded bg-gray-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-gray-600"
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <StatusPill value={item.verification_status} />
                    {stale && <StatusPill label="Out of date" tone="amber" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? editing.title : "Add evidence"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.evidence_ref}
                onChange={(e) => setField("evidence_ref", e.target.value)}
                placeholder="EV-AC-004"
              />
            </Field>
            <Field label="Type">
              <SelectInput
                value={form.evidence_type}
                onChange={(e) => setField("evidence_type", e.target.value)}
                options={EVIDENCE_TYPES}
              />
            </Field>
            <Field label="Title" className="sm:col-span-2">
              <TextInput value={form.title} onChange={(e) => setField("title", e.target.value)} />
            </Field>
            <Field
              label="Produced by"
              hint="Platform and vendor material is kept separate from the app's own evidence."
            >
              <SelectInput
                value={form.source}
                onChange={(e) => setField("source", e.target.value)}
                options={EVIDENCE_SOURCES}
              />
            </Field>
            <Field label="Access">
              <SelectInput
                value={form.access_restriction}
                onChange={(e) => setField("access_restriction", e.target.value)}
                options={ACCESS_LEVELS}
              />
            </Field>
            <Field label="Controls supported" className="sm:col-span-2">
              <RefPicker
                value={form.control_refs || []}
                onChange={(value) => setField("control_refs", value)}
                groups={controlGroups}
                placeholder="Attach to a control…"
              />
            </Field>
            <Field label="Period start">
              <TextInput
                type="date"
                value={form.period_start || ""}
                onChange={(e) => setField("period_start", e.target.value)}
              />
            </Field>
            <Field label="Period end" hint="Used to spot evidence that has gone out of date.">
              <TextInput
                type="date"
                value={form.period_end || ""}
                onChange={(e) => setField("period_end", e.target.value)}
              />
            </Field>
            <Field label="Collected on">
              <TextInput
                type="date"
                value={form.collected_at || ""}
                onChange={(e) => setField("collected_at", e.target.value)}
              />
            </Field>
            <Field label="Retain until">
              <TextInput
                type="date"
                value={form.retention_until || ""}
                onChange={(e) => setField("retention_until", e.target.value)}
              />
            </Field>
            <Field label="Owner">
              <TextInput
                value={form.owner_email}
                onChange={(e) => setField("owner_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Verification">
              <SelectInput
                value={form.verification_status}
                onChange={(e) => setField("verification_status", e.target.value)}
                options={EVIDENCE_VERIFICATION}
              />
            </Field>
            <Field
              label="Where to find it"
              className="sm:col-span-2"
              hint="A report name, a folder, or the exact query to re-run."
            >
              <TextArea rows={2} value={form.location} onChange={(e) => setField("location", e.target.value)} />
            </Field>
            <Field label="External link" className="sm:col-span-2">
              <TextInput
                value={form.external_url}
                onChange={(e) => setField("external_url", e.target.value)}
                placeholder="https://…"
              />
            </Field>
            <Field label="Attached file" className="sm:col-span-2" hint="Stored privately; opened through a short-lived link.">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-[12px] font-semibold text-gray-700 hover:border-gray-400">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {form.file_uri ? "Replace file" : "Upload file"}
                  <input type="file" className="hidden" onChange={uploadFile} disabled={uploading} />
                </label>
                {form.file_uri && (
                  <button
                    type="button"
                    onClick={() => openFile(form.file_uri)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0202ff] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open attached file
                  </button>
                )}
                {form.file_uri && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-gray-500">
                    <Paperclip className="h-3.5 w-3.5" />
                    attached
                  </span>
                )}
              </div>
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
                Delete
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

export default function ComplianceEvidencePage() {
  return (
    <ComplianceGate>
      <EvidenceBody />
    </ComplianceGate>
  );
}
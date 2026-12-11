import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, ShieldCheck } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";
import {
  CONTROL_DOMAINS, IMPLEMENTATION_STATUSES, VERIFICATION_STATUSES, REVIEW_CADENCES,
  SOC2_CRITERIA, SOC2_GROUPS, ISO_ANNEX_A, ISO_CLAUSES, ISO_THEMES,
  ISO42001_ANNEX_A, ISO42001_CLAUSES, ISO42001_THEMES,
} from "@/lib/compliance/frameworks";

const SOC2_PICKER = SOC2_GROUPS.map((group) => ({
  label: group.label,
  options: SOC2_CRITERIA.filter((c) => c.group === group.key).map((c) => ({
    value: c.ref,
    label: `${c.ref} — ${c.title}`,
    chipLabel: c.ref,
  })),
}));

const ISO_PICKER = [
  {
    label: "Management system clauses",
    options: ISO_CLAUSES.map((c) => ({ value: c.ref, label: `${c.ref} — ${c.title}`, chipLabel: c.ref })),
  },
  ...ISO_THEMES.filter((t) => t.key !== "management_system").map((theme) => ({
    label: `${theme.label} (${theme.note})`,
    options: ISO_ANNEX_A.filter((c) => c.theme === theme.key).map((c) => ({
      value: c.ref,
      label: `${c.ref} — ${c.title}`,
      chipLabel: c.ref,
    })),
  })),
];

const ISO42001_PICKER = [
  {
    label: "AI management system clauses",
    options: ISO42001_CLAUSES.map((c) => ({ value: c.ref, label: `${c.ref} — ${c.title}`, chipLabel: c.ref })),
  },
  ...ISO42001_THEMES.filter((t) => t.key !== "management_system").map((theme) => ({
    label: `${theme.label} (${theme.note})`,
    options: ISO42001_ANNEX_A.filter((c) => c.theme === theme.key).map((c) => ({
      value: c.ref,
      label: `${c.ref} — ${c.title}`,
      chipLabel: c.ref,
    })),
  })),
];

const BLANK = {
  control_ref: "",
  title: "",
  domain: "access",
  control_type: "preventive",
  objective: "",
  description: "",
  implementation_status: "not_started",
  verification_status: "unverified",
  frequency: "continuous",
  review_cadence: "quarterly",
  evidence_expectation: "",
  owner_email: "",
  notes: "",
  last_reviewed_at: "",
  next_review_at: "",
};

const domainLabel = (value) => CONTROL_DOMAINS.find((d) => d.value === value)?.label || value;

function ControlsBody() {
  const [controls, setControls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [soc2Refs, setSoc2Refs] = useState([]);
  const [isoRefs, setIsoRefs] = useState([]);
  const [iso42001Refs, setIso42001Refs] = useState([]);
  const [formError, setFormError] = useState("");

  const load = async () => {
    setLoading(true);
    const result = await base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 });
    setControls(result?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return controls.filter((control) => {
      if (domain && control.domain !== domain) return false;
      if (status && control.implementation_status !== status) return false;
      if (!term) return true;
      return `${control.control_ref} ${control.title} ${control.description || ""} ${control.owner_email || ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [controls, search, domain, status]);

  const counts = useMemo(() => {
    const implemented = controls.filter((c) =>
      ["implemented", "operating", "verified"].includes(c.implementation_status)
    ).length;
    const verified = controls.filter(
      (c) => c.implementation_status === "verified" || c.verification_status === "auditor_reviewed"
    ).length;
    return { total: controls.length, implemented, verified };
  }, [controls]);

  const openNew = () => {
    setEditing(null);
    setForm(BLANK);
    setSoc2Refs([]);
    setIsoRefs([]);
    setIso42001Refs([]);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (control) => {
    setEditing(control);
    setForm({ ...BLANK, ...control });
    const mappings = control.framework_mappings || [];
    setSoc2Refs(mappings.filter((m) => m.framework === "soc2").map((m) => m.ref));
    setIsoRefs(mappings.filter((m) => m.framework === "iso27001").map((m) => m.ref));
    setIso42001Refs(mappings.filter((m) => m.framework === "iso42001").map((m) => m.ref));
    setFormError("");
    setOpen(true);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.control_ref.trim() || !form.title.trim()) {
      setFormError("A control needs a reference and a title.");
      return;
    }
    setSaving(true);
    const payload = {
      control_ref: form.control_ref.trim(),
      title: form.title.trim(),
      domain: form.domain,
      control_type: form.control_type,
      objective: form.objective,
      description: form.description,
      implementation_status: form.implementation_status,
      verification_status: form.verification_status,
      frequency: form.frequency,
      review_cadence: form.review_cadence,
      evidence_expectation: form.evidence_expectation,
      owner_email: form.owner_email,
      notes: form.notes,
      last_reviewed_at: form.last_reviewed_at || undefined,
      next_review_at: form.next_review_at || undefined,
      framework_mappings: [
        ...soc2Refs.map((ref) => ({ framework: "soc2", ref })),
        ...isoRefs.map((ref) => ({ framework: "iso27001", ref })),
        ...iso42001Refs.map((ref) => ({ framework: "iso42001", ref })),
      ],
    };
    try {
      if (editing) {
        await base44.entities.ComplianceControl.update(editing.id, payload);
        toast.success("Control updated");
      } else {
        await base44.entities.ComplianceControl.create(payload);
        toast.success("Control added");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The control could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete ${editing.control_ref}? Evidence and gaps that reference it keep their reference text.`)) return;
    setSaving(true);
    try {
      await base44.entities.ComplianceControl.delete(editing.id);
      toast.success("Control deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The control could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ComplianceShell
      title="Control register"
      subtitle="One register, mapped to all three frameworks. A control is only verified when evidence exists and someone has confirmed it."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          New control
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, title, owner…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          options={CONTROL_DOMAINS}
          placeholder="All domains"
          className="w-auto min-w-[150px]"
        />
        <SelectInput
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={IMPLEMENTATION_STATUSES}
          placeholder="Any status"
          className="w-auto min-w-[150px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {counts.total} controls · {counts.implemented} implemented or operating · {counts.verified} verified
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={controls.length ? "No controls match those filters" : "The register is empty"}
          description={
            controls.length
              ? "Clear the search or filters to see the rest of the register."
              : "Add the first control, or load the starter register from the readiness package."
          }
          action={
            !controls.length ? (
              <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
                <Plus className="mr-1.5 h-4 w-4" />
                New control
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {filtered.map((control) => {
            const mappings = control.framework_mappings || [];
            const soc2 = mappings.filter((m) => m.framework === "soc2").map((m) => m.ref);
            const iso = mappings.filter((m) => m.framework === "iso27001").map((m) => m.ref);
            const iso42001 = mappings.filter((m) => m.framework === "iso42001").map((m) => m.ref);
            return (
              <button
                key={control.id}
                onClick={() => openEdit(control)}
                className="block w-full border-b border-gray-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[11px] font-bold tabular-nums text-gray-400">
                        {control.control_ref}
                      </span>
                      <span className="text-[13px] font-semibold text-gray-900">{control.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-gray-500">
                      {domainLabel(control.domain)}
                      {control.owner_email ? ` · ${control.owner_email}` : " · no owner named"}
                      {mappings.length === 0 ? " · not mapped" : ` · ${mappings.length} mappings`}
                    </p>
                    {(soc2.length > 0 || iso.length > 0 || iso42001.length > 0) && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {soc2.slice(0, 8).map((ref) => (
                          <span key={`s-${ref}`} className="rounded bg-blue-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-700">
                            {ref}
                          </span>
                        ))}
                        {iso.slice(0, 8).map((ref) => (
                          <span key={`i-${ref}`} className="rounded bg-teal-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-teal-700">
                            {ref}
                          </span>
                        ))}
                        {iso42001.slice(0, 8).map((ref) => (
                          <span key={`a-${ref}`} className="rounded bg-violet-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-violet-700">
                            {ref}
                          </span>
                        ))}
                        {soc2.length + iso.length + iso42001.length > 16 && (
                          <span className="px-1 text-[10.5px] font-semibold text-gray-400">
                            +{soc2.length + iso.length + iso42001.length - 16}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <StatusPill value={control.implementation_status} />
                    <StatusPill value={control.verification_status} />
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
            <DialogTitle>{editing ? editing.control_ref : "New control"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.control_ref}
                onChange={(event) => setField("control_ref", event.target.value)}
                placeholder="CL-AC-05"
              />
            </Field>
            <Field label="Domain">
              <SelectInput
                value={form.domain}
                onChange={(event) => setField("domain", event.target.value)}
                options={CONTROL_DOMAINS}
              />
            </Field>
            <Field label="Title" className="sm:col-span-2">
              <TextInput
                value={form.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="Quarterly review of privileged access"
              />
            </Field>
            <Field label="Objective" className="sm:col-span-2" hint="The risk or requirement this control addresses.">
              <TextArea
                rows={2}
                value={form.objective}
                onChange={(event) => setField("objective", event.target.value)}
              />
            </Field>
            <Field label="How it operates" className="sm:col-span-2" hint="What happens, when, and by whom.">
              <TextArea
                rows={3}
                value={form.description}
                onChange={(event) => setField("description", event.target.value)}
              />
            </Field>
            <Field label="Implementation">
              <SelectInput
                value={form.implementation_status}
                onChange={(event) => setField("implementation_status", event.target.value)}
                options={IMPLEMENTATION_STATUSES}
              />
            </Field>
            <Field label="Confidence in the claim">
              <SelectInput
                value={form.verification_status}
                onChange={(event) => setField("verification_status", event.target.value)}
                options={VERIFICATION_STATUSES}
              />
            </Field>
            <Field label="Control type">
              <SelectInput
                value={form.control_type}
                onChange={(event) => setField("control_type", event.target.value)}
                options={[
                  { value: "preventive", label: "Preventive" },
                  { value: "detective", label: "Detective" },
                  { value: "corrective", label: "Corrective" },
                ]}
              />
            </Field>
            <Field label="Frequency">
              <SelectInput
                value={form.frequency}
                onChange={(event) => setField("frequency", event.target.value)}
                options={[
                  { value: "continuous", label: "Continuous" },
                  { value: "event_driven", label: "Event driven" },
                  { value: "daily", label: "Daily" },
                  { value: "weekly", label: "Weekly" },
                  { value: "monthly", label: "Monthly" },
                  { value: "quarterly", label: "Quarterly" },
                  { value: "annual", label: "Annually" },
                  { value: "one_time", label: "One time" },
                ]}
              />
            </Field>
            <Field label="Owner email">
              <TextInput
                value={form.owner_email}
                onChange={(event) => setField("owner_email", event.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Review cadence">
              <SelectInput
                value={form.review_cadence}
                onChange={(event) => setField("review_cadence", event.target.value)}
                options={REVIEW_CADENCES}
              />
            </Field>
            <Field label="Last reviewed">
              <TextInput
                type="date"
                value={form.last_reviewed_at || ""}
                onChange={(event) => setField("last_reviewed_at", event.target.value)}
              />
            </Field>
            <Field label="Next review">
              <TextInput
                type="date"
                value={form.next_review_at || ""}
                onChange={(event) => setField("next_review_at", event.target.value)}
              />
            </Field>
            <Field
              label="Evidence expectation"
              className="sm:col-span-2"
              hint="What an auditor should be able to see if this control is working."
            >
              <TextArea
                rows={2}
                value={form.evidence_expectation}
                onChange={(event) => setField("evidence_expectation", event.target.value)}
              />
            </Field>

            <Field label="SOC 2 criteria" className="sm:col-span-2">
              <RefPicker
                value={soc2Refs}
                onChange={setSoc2Refs}
                groups={SOC2_PICKER}
                placeholder="Map a SOC 2 criterion…"
              />
            </Field>
            <Field label="ISO/IEC 27001 requirements" className="sm:col-span-2">
              <RefPicker
                value={isoRefs}
                onChange={setIsoRefs}
                groups={ISO_PICKER}
                placeholder="Map an Annex A control or clause…"
              />
            </Field>
            <Field label="ISO/IEC 42001 requirements" className="sm:col-span-2">
              <RefPicker
                value={iso42001Refs}
                onChange={setIso42001Refs}
                groups={ISO42001_PICKER}
                placeholder="Map an AI control or clause…"
              />
            </Field>

            <Field label="Notes" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.notes}
                onChange={(event) => setField("notes", event.target.value)}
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
                Delete control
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

export default function ComplianceControls() {
  return (
    <ComplianceGate>
      <ControlsBody />
    </ComplianceGate>
  );
}
import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, AlertTriangle } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker } from "@/components/compliance/fields";

const CATEGORIES = [
  { value: "access", label: "Access" },
  { value: "data_exposure", label: "Data exposure" },
  { value: "availability", label: "Availability" },
  { value: "vendor", label: "Vendor" },
  { value: "people", label: "People" },
  { value: "compliance", label: "Compliance" },
  { value: "ai", label: "AI" },
  { value: "integrity", label: "Integrity" },
  { value: "privacy", label: "Privacy" },
  { value: "operational", label: "Operational" },
];

const TREATMENTS = [
  { value: "mitigate", label: "Mitigate" },
  { value: "accept", label: "Accept" },
  { value: "transfer", label: "Transfer" },
  { value: "avoid", label: "Avoid" },
];

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "treated", label: "Treated" },
  { value: "monitoring", label: "Monitoring" },
  { value: "closed", label: "Closed" },
];

const SCALE = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

const BLANK = {
  risk_ref: "",
  title: "",
  description: "",
  category: "access",
  likelihood: 3,
  impact: 3,
  treatment: "mitigate",
  treatment_plan: "",
  residual_likelihood: 2,
  residual_impact: 3,
  owner_email: "",
  status: "open",
  control_refs: [],
  review_date: "",
  notes: "",
};

function scoreTone(score) {
  if (score >= 15) return "bg-rose-50 text-rose-700 border-rose-200";
  if (score >= 8) return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

function RisksBody() {
  const [items, setItems] = useState([]);
  const [controls, setControls] = useState([]);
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
    const [riskResult, controlResult] = await Promise.all([
      base44.entities.ComplianceRisk.list({ sort: "-created_date", limit: 300 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    setItems(riskResult?.items || []);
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
      if (status && item.status !== status) return false;
      if (!term) return true;
      return `${item.risk_ref || ""} ${item.title} ${item.owner_email || ""}`.toLowerCase().includes(term);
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
      setFormError("A risk needs a title.");
      return;
    }
    setSaving(true);
    const likelihood = Number(form.likelihood) || 1;
    const impact = Number(form.impact) || 1;
    const residualLikelihood = Number(form.residual_likelihood) || 1;
    const residualImpact = Number(form.residual_impact) || 1;
    const payload = {
      risk_ref: form.risk_ref.trim(),
      title: form.title.trim(),
      description: form.description,
      category: form.category,
      likelihood,
      impact,
      inherent_score: likelihood * impact,
      treatment: form.treatment,
      treatment_plan: form.treatment_plan,
      residual_likelihood: residualLikelihood,
      residual_impact: residualImpact,
      residual_score: residualLikelihood * residualImpact,
      owner_email: form.owner_email,
      status: form.status,
      control_refs: form.control_refs || [],
      review_date: form.review_date || undefined,
      notes: form.notes,
    };
    try {
      if (editing) {
        await base44.entities.ComplianceRisk.update(editing.id, payload);
        toast.success("Risk updated");
      } else {
        await base44.entities.ComplianceRisk.create(payload);
        toast.success("Risk added");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The risk could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete ${editing.risk_ref || editing.title}?`)) return;
    setSaving(true);
    try {
      await base44.entities.ComplianceRisk.delete(editing.id);
      toast.success("Risk deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The risk could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  const highResidual = items.filter((item) => (item.residual_score || 0) >= 15).length;

  return (
    <ComplianceShell
      title="Risk register"
      subtitle="What could go wrong, what was decided about it, and where it stands after treatment. Accepting a risk is a decision with a name against it."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          New risk
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search risks…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={STATUSES}
          placeholder="Any status"
          className="w-auto min-w-[150px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {items.length} risks · {highResidual} with a residual score of 15 or above
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title={items.length ? "No risks match" : "No risks recorded"}
          description={
            items.length
              ? "Clear the search or status filter."
              : "The risk assessment is what the rest of the file hangs from: record the few risks that actually matter before mapping controls to them."
          }
          action={
            <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
              <Plus className="mr-1.5 h-4 w-4" />
              New risk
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
                      {item.risk_ref || "—"}
                    </span>
                    <span className="text-[13px] font-semibold text-gray-900">{item.title}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-gray-500">
                    {CATEGORIES.find((c) => c.value === item.category)?.label || item.category}
                    {" · "}
                    {TREATMENTS.find((t) => t.value === item.treatment)?.label || item.treatment}
                    {item.owner_email ? ` · ${item.owner_email}` : " · no owner named"}
                    {item.review_date ? ` · review ${item.review_date}` : " · no review date"}
                  </p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-2">
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums ${scoreTone(item.residual_score || 0)}`}>
                    {item.residual_score ?? "—"}
                  </span>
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
            <DialogTitle>{editing ? editing.risk_ref || editing.title : "New risk"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.risk_ref}
                onChange={(e) => setField("risk_ref", e.target.value)}
                placeholder="RISK-04"
              />
            </Field>
            <Field label="Category">
              <SelectInput
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                options={CATEGORIES}
              />
            </Field>
            <Field label="Title" className="sm:col-span-2">
              <TextInput value={form.title} onChange={(e) => setField("title", e.target.value)} />
            </Field>
            <Field label="What could happen" className="sm:col-span-2">
              <TextArea rows={3} value={form.description} onChange={(e) => setField("description", e.target.value)} />
            </Field>
            <Field label="Likelihood before treatment">
              <SelectInput
                value={String(form.likelihood)}
                onChange={(e) => setField("likelihood", e.target.value)}
                options={SCALE}
              />
            </Field>
            <Field label="Impact before treatment">
              <SelectInput
                value={String(form.impact)}
                onChange={(e) => setField("impact", e.target.value)}
                options={SCALE}
              />
            </Field>
            <Field label="Treatment">
              <SelectInput
                value={form.treatment}
                onChange={(e) => setField("treatment", e.target.value)}
                options={TREATMENTS}
              />
            </Field>
            <Field label="Status">
              <SelectInput
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                options={STATUSES}
              />
            </Field>
            <Field label="Treatment plan" className="sm:col-span-2">
              <TextArea rows={3} value={form.treatment_plan} onChange={(e) => setField("treatment_plan", e.target.value)} />
            </Field>
            <Field label="Residual likelihood">
              <SelectInput
                value={String(form.residual_likelihood)}
                onChange={(e) => setField("residual_likelihood", e.target.value)}
                options={SCALE}
              />
            </Field>
            <Field label="Residual impact">
              <SelectInput
                value={String(form.residual_impact)}
                onChange={(e) => setField("residual_impact", e.target.value)}
                options={SCALE}
              />
            </Field>
            <Field label="Owner">
              <TextInput
                value={form.owner_email}
                onChange={(e) => setField("owner_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Review date">
              <TextInput
                type="date"
                value={form.review_date || ""}
                onChange={(e) => setField("review_date", e.target.value)}
              />
            </Field>
            <Field label="Controls that address this risk" className="sm:col-span-2">
              <RefPicker
                value={form.control_refs || []}
                onChange={(value) => setField("control_refs", value)}
                groups={controlGroups}
                placeholder="Link a control…"
              />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <TextArea rows={2} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
            </Field>
          </div>

          <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-[12px] text-gray-600">
            Inherent score{" "}
            <span className="font-bold text-gray-900">
              {(Number(form.likelihood) || 1) * (Number(form.impact) || 1)}
            </span>
            {" · "}residual score{" "}
            <span className="font-bold text-gray-900">
              {(Number(form.residual_likelihood) || 1) * (Number(form.residual_impact) || 1)}
            </span>
          </p>

          {formError && <p className="mt-2 text-[12.5px] font-medium text-rose-600">{formError}</p>}

          <DialogFooter className="mt-4 flex items-center justify-between gap-2 sm:justify-between">
            {editing ? (
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                className="text-[12px] font-semibold text-gray-500 hover:text-rose-600 disabled:opacity-50"
              >
                Delete risk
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

export default function ComplianceRisks() {
  return (
    <ComplianceGate>
      <RisksBody />
    </ComplianceGate>
  );
}
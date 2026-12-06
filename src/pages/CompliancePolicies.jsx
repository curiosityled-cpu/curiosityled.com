import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Search, ScrollText } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextInput, TextArea, SelectInput, RefPicker, ListEditor } from "@/components/compliance/fields";
import { POLICY_STATUSES, REVIEW_CADENCES } from "@/lib/compliance/frameworks";
import PolicyApprovalPanel from "@/components/compliance/policies/PolicyApprovalPanel";

const CATEGORIES = [
  { value: "security", label: "Information security" },
  { value: "access", label: "Access control" },
  { value: "change", label: "Change management" },
  { value: "incident", label: "Incident response" },
  { value: "vendor", label: "Vendor management" },
  { value: "people", label: "People and training" },
  { value: "data_protection", label: "Data protection" },
  { value: "resilience", label: "Backup and continuity" },
  { value: "ai_governance", label: "AI governance" },
  { value: "privacy", label: "Privacy" },
  { value: "acceptable_use", label: "Acceptable use" },
  { value: "retention", label: "Retention and deletion" },
];

const FACT_FIELDS = [
  { key: "field", label: "Fact needed" },
  { key: "why_needed", label: "Why the policy needs it" },
  { key: "value", label: "Confirmed value" },
  { key: "confirmed_by", label: "Confirmed by" },
];

const BLANK = {
  policy_ref: "",
  title: "",
  category: "security",
  status: "draft",
  version: "0.1",
  owner_email: "",
  approver_email: "",
  effective_date: "",
  review_cadence: "annual",
  next_review_at: "",
  purpose: "",
  scope_statement: "",
  body: "",
  open_facts: [],
  control_refs: [],
};

function PoliciesBody() {
  const [policies, setPolicies] = useState([]);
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
    const [policyResult, controlResult] = await Promise.all([
      base44.entities.CompliancePolicy.list({ sort: "policy_ref", limit: 200 }),
      base44.entities.ComplianceControl.list({ sort: "control_ref", limit: 500 }),
    ]);
    setPolicies(policyResult?.items || []);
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
    return policies.filter((policy) => {
      if (status && policy.status !== status) return false;
      if (!term) return true;
      return `${policy.policy_ref} ${policy.title} ${policy.owner_email || ""}`.toLowerCase().includes(term);
    });
  }, [policies, search, status]);

  const openNew = () => {
    setEditing(null);
    setForm(BLANK);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (policy) => {
    setEditing(policy);
    setForm({ ...BLANK, ...policy });
    setFormError("");
    setOpen(true);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.title.trim()) {
      setFormError("A policy needs a title.");
      return;
    }
    setSaving(true);
    const payload = {
      policy_ref: form.policy_ref.trim(),
      title: form.title.trim(),
      category: form.category,
      status: form.status,
      version: form.version,
      owner_email: form.owner_email,
      approver_email: form.approver_email,
      effective_date: form.effective_date || undefined,
      review_cadence: form.review_cadence,
      next_review_at: form.next_review_at || undefined,
      purpose: form.purpose,
      scope_statement: form.scope_statement,
      body: form.body,
      open_facts: form.open_facts || [],
      control_refs: form.control_refs || [],
      approved_at: form.status === "approved" ? form.approved_at || new Date().toISOString() : undefined,
    };
    try {
      if (editing) {
        await base44.entities.CompliancePolicy.update(editing.id, payload);
        toast.success("Policy updated");
      } else {
        await base44.entities.CompliancePolicy.create(payload);
        toast.success("Policy created");
      }
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The policy could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete ${editing.policy_ref || editing.title}?`)) return;
    setSaving(true);
    try {
      await base44.entities.CompliancePolicy.delete(editing.id);
      toast.success("Policy deleted");
      setOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "The policy could not be deleted.");
    } finally {
      setSaving(false);
    }
  };

  const approvedCount = policies.filter((p) => p.status === "approved").length;
  const unfilledFacts = policies.reduce(
    (sum, policy) => sum + (policy.open_facts || []).filter((fact) => !fact.value).length,
    0
  );

  return (
    <ComplianceShell
      title="Policy library"
      subtitle="Governance and operational policies with a version, an approver and a review date. A draft is a proposal; only an approved policy is issued."
      action={
        <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
          <Plus className="mr-1.5 h-4 w-4" />
          New policy
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search policies…"
            className="pl-8"
          />
        </div>
        <SelectInput
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={POLICY_STATUSES}
          placeholder="Any status"
          className="w-auto min-w-[150px]"
        />
      </div>

      <p className="text-[12px] text-gray-500">
        {policies.length} policies · {approvedCount} approved
        {unfilledFacts > 0 ? ` · ${unfilledFacts} facts still to confirm` : ""}
      </p>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={policies.length ? "No policies match" : "No policies yet"}
          description={
            policies.length
              ? "Clear the search or status filter."
              : "Start with the information security policy: it is the one every other policy hangs from."
          }
          action={
            <Button onClick={openNew} className="bg-[#0202ff] hover:bg-[#0101dd]">
              <Plus className="mr-1.5 h-4 w-4" />
              New policy
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {filtered.map((policy) => {
            const missing = (policy.open_facts || []).filter((fact) => !fact.value).length;
            return (
              <button
                key={policy.id}
                onClick={() => openEdit(policy)}
                className="block w-full border-b border-gray-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[11px] font-bold tabular-nums text-gray-400">
                        {policy.policy_ref || "—"}
                      </span>
                      <span className="text-[13px] font-semibold text-gray-900">{policy.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-gray-500">
                      v{policy.version || "0.1"}
                      {policy.owner_email ? ` · ${policy.owner_email}` : " · no owner named"}
                      {missing > 0 ? ` · ${missing} facts to confirm` : ""}
                    </p>
                  </div>
                  <StatusPill value={policy.status} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? editing.title : "New policy"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Reference">
              <TextInput
                value={form.policy_ref}
                onChange={(e) => setField("policy_ref", e.target.value)}
                placeholder="POL-AC-01"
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
            <Field label="Status">
              <SelectInput
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                options={POLICY_STATUSES}
              />
            </Field>
            <Field label="Version">
              <TextInput value={form.version} onChange={(e) => setField("version", e.target.value)} />
            </Field>
            <Field label="Owner">
              <TextInput
                value={form.owner_email}
                onChange={(e) => setField("owner_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Approver" hint="Only an approved policy counts as issued.">
              <TextInput
                value={form.approver_email}
                onChange={(e) => setField("approver_email", e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="Effective date">
              <TextInput
                type="date"
                value={form.effective_date || ""}
                onChange={(e) => setField("effective_date", e.target.value)}
              />
            </Field>
            <Field label="Review cadence">
              <SelectInput
                value={form.review_cadence}
                onChange={(e) => setField("review_cadence", e.target.value)}
                options={REVIEW_CADENCES}
              />
            </Field>
            <Field label="Next review">
              <TextInput
                type="date"
                value={form.next_review_at || ""}
                onChange={(e) => setField("next_review_at", e.target.value)}
              />
            </Field>
            <Field label="Purpose" className="sm:col-span-2">
              <TextArea rows={2} value={form.purpose} onChange={(e) => setField("purpose", e.target.value)} />
            </Field>
            <Field label="Who it applies to" className="sm:col-span-2">
              <TextArea
                rows={2}
                value={form.scope_statement}
                onChange={(e) => setField("scope_statement", e.target.value)}
              />
            </Field>
            <Field
              label="Policy text (markdown)"
              className="sm:col-span-2"
              hint="Leave a fact blank rather than inventing it — list it under facts to confirm below."
            >
              <TextArea
                rows={14}
                value={form.body}
                onChange={(e) => setField("body", e.target.value)}
                className="font-mono text-[12px] leading-relaxed"
              />
            </Field>
            <Field
              label="Facts to confirm"
              className="sm:col-span-2"
              hint="Organisation-specific details the policy needs. An unfilled fact is a visible hole, not an assumption."
            >
              <ListEditor
                items={form.open_facts}
                onChange={(value) => setField("open_facts", value)}
                fields={FACT_FIELDS}
                addLabel="Add fact"
                blank={{ field: "", why_needed: "", value: "", confirmed_by: "" }}
              />
            </Field>
            <Field label="Controls this policy supports" className="sm:col-span-2">
              <RefPicker
                value={form.control_refs || []}
                onChange={(value) => setField("control_refs", value)}
                groups={controlGroups}
                placeholder="Link a control…"
              />
            </Field>
          </div>

          {editing && (
            <PolicyApprovalPanel
              policy={{ ...editing, open_facts: form.open_facts }}
              onDone={async () => {
                setOpen(false);
                await load();
              }}
            />
          )}

          {formError && <p className="mt-3 text-[12.5px] font-medium text-rose-600">{formError}</p>}

          <DialogFooter className="mt-4 flex items-center justify-between gap-2 sm:justify-between">
            {editing ? (
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                className="text-[12px] font-semibold text-gray-500 hover:text-rose-600 disabled:opacity-50"
              >
                Delete policy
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

export default function CompliancePolicies() {
  return (
    <ComplianceGate>
      <PoliciesBody />
    </ComplianceGate>
  );
}
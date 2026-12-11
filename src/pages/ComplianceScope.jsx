import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, Save, Compass } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import { Field, TextInput, TextArea, SelectInput, ListEditor } from "@/components/compliance/fields";

const BLANK = {
  title: "Curiosity Led application",
  status: "draft",
  applies_to: "",
  boundary_summary: "",
  audit_period_start: "",
  audit_period_end: "",
  framework_targets: ["soc2", "iso27001", "iso42001"],
  in_scope_systems: [],
  out_of_scope: [],
  data_categories: [],
  data_flows: [],
  dependencies: [],
  stakeholders: [],
  assumptions: [],
  owner_email: "",
  last_reviewed_at: "",
  next_review_at: "",
};

const SENSITIVITY = [
  { value: "public", label: "Public" },
  { value: "internal", label: "Internal" },
  { value: "confidential", label: "Confidential" },
  { value: "restricted", label: "Restricted" },
];

const DEPENDENCY_CATEGORY = [
  { value: "platform", label: "Hosting platform" },
  { value: "subprocessor", label: "Subprocessor" },
  { value: "integration", label: "Integration" },
  { value: "tooling", label: "Tooling" },
];

const SYSTEM_FIELDS = [
  { key: "name", label: "System" },
  { key: "type", label: "Type" },
  { key: "owner", label: "Accountable person" },
  { key: "notes", label: "Notes", type: "textarea", wide: true },
];

const OUT_FIELDS = [
  { key: "item", label: "Excluded item" },
  { key: "rationale", label: "Why it is excluded", type: "textarea", wide: true },
];

const DATA_FIELDS = [
  { key: "name", label: "Category" },
  { key: "sensitivity", label: "Sensitivity", type: "select", options: SENSITIVITY },
  { key: "description", label: "What it holds", type: "textarea", wide: true },
  { key: "retention", label: "Retention position" },
];

const FLOW_FIELDS = [
  { key: "name", label: "Flow" },
  { key: "mechanism", label: "Mechanism" },
  { key: "from", label: "From" },
  { key: "to", label: "To" },
  { key: "data", label: "Data", type: "textarea", wide: true },
];

const DEPENDENCY_FIELDS = [
  { key: "name", label: "Name" },
  { key: "category", label: "Category", type: "select", options: DEPENDENCY_CATEGORY },
  { key: "assurance", label: "Assurance today", placeholder: "Report, certificate, or none" },
  { key: "notes", label: "Notes", type: "textarea", wide: true },
];

const STAKEHOLDER_FIELDS = [
  { key: "name", label: "Name" },
  { key: "role", label: "Role" },
  { key: "responsibility", label: "Responsibility", type: "textarea", wide: true },
];

const ASSUMPTION_FIELDS = [
  { key: "assumption", label: "Assumption", type: "textarea", wide: true },
  { key: "impact_if_wrong", label: "If it is wrong" },
  { key: "confirm_with", label: "Confirm with" },
];

function Section({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      <h3 className="text-[14px] font-bold text-gray-900">{title}</h3>
      {description && <p className="mt-0.5 mb-3 text-[12px] leading-relaxed text-gray-500">{description}</p>}
      <div className={description ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

function ScopeBody() {
  const [form, setForm] = useState(BLANK);
  const [recordId, setRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const result = await base44.entities.ComplianceScope.list({ sort: "-created_date", limit: 1 });
      const existing = result?.items?.[0];
      if (existing) {
        setRecordId(existing.id);
        setForm({ ...BLANK, ...existing });
      }
      setLoading(false);
    })();
  }, []);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const toggleFramework = (id) => {
    const current = form.framework_targets || [];
    setField(
      "framework_targets",
      current.includes(id) ? current.filter((f) => f !== id) : [...current, id]
    );
  };

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("The scope needs a title.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      status: form.status,
      applies_to: form.applies_to,
      boundary_summary: form.boundary_summary,
      audit_period_start: form.audit_period_start || undefined,
      audit_period_end: form.audit_period_end || undefined,
      framework_targets: form.framework_targets || [],
      in_scope_systems: form.in_scope_systems || [],
      out_of_scope: form.out_of_scope || [],
      data_categories: form.data_categories || [],
      data_flows: form.data_flows || [],
      dependencies: form.dependencies || [],
      stakeholders: form.stakeholders || [],
      assumptions: form.assumptions || [],
      owner_email: form.owner_email,
      last_reviewed_at: form.last_reviewed_at || undefined,
      next_review_at: form.next_review_at || undefined,
    };
    try {
      if (recordId) {
        await base44.entities.ComplianceScope.update(recordId, payload);
      } else {
        const created = await base44.entities.ComplianceScope.create(payload);
        setRecordId(created.id);
      }
      toast.success("Scope saved");
    } catch (err) {
      toast.error(err?.message || "The scope could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ComplianceShell title="Audit scope" subtitle="Loading the scope…" showNote={false}>
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </ComplianceShell>
    );
  }

  return (
    <ComplianceShell
      title="Audit scope"
      subtitle="The boundary, the data, the dependencies and the assumptions still to confirm. This is the paragraph an auditor reads first."
      action={
        <Button onClick={save} disabled={saving} className="bg-[#0202ff] hover:bg-[#0101dd]">
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save scope
        </Button>
      }
    >
      <Section title="Boundary" description="What is being examined, and where the examination stops.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <TextInput value={form.title} onChange={(e) => setField("title", e.target.value)} />
          </Field>
          <Field label="Status">
            <div className="flex items-center gap-2">
              <SelectInput
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                options={[
                  { value: "draft", label: "Draft" },
                  { value: "in_review", label: "In review" },
                  { value: "approved", label: "Approved" },
                ]}
              />
              <StatusPill value={form.status} />
            </div>
          </Field>
          <Field label="Applies to" className="sm:col-span-2">
            <TextInput
              value={form.applies_to}
              onChange={(e) => setField("applies_to", e.target.value)}
              placeholder="The published application, its backend functions, and the data it holds"
            />
          </Field>
          <Field label="Boundary summary" className="sm:col-span-2">
            <TextArea
              rows={4}
              value={form.boundary_summary}
              onChange={(e) => setField("boundary_summary", e.target.value)}
              placeholder="Where the boundary sits, what it covers, and what it deliberately leaves out."
            />
          </Field>
          <Field label="Audit period start">
            <TextInput
              type="date"
              value={form.audit_period_start || ""}
              onChange={(e) => setField("audit_period_start", e.target.value)}
            />
          </Field>
          <Field label="Audit period end">
            <TextInput
              type="date"
              value={form.audit_period_end || ""}
              onChange={(e) => setField("audit_period_end", e.target.value)}
            />
          </Field>
          <Field label="Frameworks documented" className="sm:col-span-2">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "soc2", label: "SOC 2" },
                { id: "iso27001", label: "ISO/IEC 27001" },
                { id: "iso42001", label: "ISO/IEC 42001" },
              ].map((framework) => {
                const active = (form.framework_targets || []).includes(framework.id);
                return (
                  <button
                    key={framework.id}
                    type="button"
                    onClick={() => toggleFramework(framework.id)}
                    className={
                      active
                        ? "rounded-lg border border-[#0202ff] bg-[#0202ff] px-3 py-1.5 text-[12px] font-semibold text-white"
                        : "rounded-lg border border-gray-300 px-3 py-1.5 text-[12px] font-semibold text-gray-600 hover:border-gray-400"
                    }
                  >
                    {framework.label}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
      </Section>

      <Section title="Systems in scope" description="Each system inside the boundary, and who is accountable for it.">
        <ListEditor
          items={form.in_scope_systems}
          onChange={(value) => setField("in_scope_systems", value)}
          fields={SYSTEM_FIELDS}
          addLabel="Add system"
          blank={{ name: "", type: "", owner: "", notes: "" }}
        />
      </Section>

      <Section
        title="Deliberately out of scope"
        description="An exclusion without a reason is the first thing an auditor challenges."
      >
        <ListEditor
          items={form.out_of_scope}
          onChange={(value) => setField("out_of_scope", value)}
          fields={OUT_FIELDS}
          addLabel="Add exclusion"
          blank={{ item: "", rationale: "" }}
        />
      </Section>

      <Section title="Data categories" description="What the scoped system holds, how sensitive it is, and how long it is kept.">
        <ListEditor
          items={form.data_categories}
          onChange={(value) => setField("data_categories", value)}
          fields={DATA_FIELDS}
          addLabel="Add data category"
          blank={{ name: "", description: "", sensitivity: "internal", retention: "" }}
        />
      </Section>

      <Section title="Data flows" description="Where data moves, in and out of the boundary, and by what mechanism.">
        <ListEditor
          items={form.data_flows}
          onChange={(value) => setField("data_flows", value)}
          fields={FLOW_FIELDS}
          addLabel="Add flow"
          blank={{ name: "", from: "", to: "", data: "", mechanism: "" }}
        />
      </Section>

      <Section
        title="Third-party dependencies"
        description="Kept separate from the app's own controls, so platform assurance is never presented as the app's own."
      >
        <ListEditor
          items={form.dependencies}
          onChange={(value) => setField("dependencies", value)}
          fields={DEPENDENCY_FIELDS}
          addLabel="Add dependency"
          blank={{ name: "", category: "platform", assurance: "", notes: "" }}
        />
      </Section>

      <Section title="Accountability" description="Who owns the scope, and who is answerable for the controls and evidence.">
        <div className="mb-3 grid gap-3 sm:grid-cols-3">
          <Field label="Scope owner">
            <TextInput
              value={form.owner_email}
              onChange={(e) => setField("owner_email", e.target.value)}
              placeholder="name@company.com"
            />
          </Field>
          <Field label="Last reviewed">
            <TextInput
              type="date"
              value={form.last_reviewed_at || ""}
              onChange={(e) => setField("last_reviewed_at", e.target.value)}
            />
          </Field>
          <Field label="Next review">
            <TextInput
              type="date"
              value={form.next_review_at || ""}
              onChange={(e) => setField("next_review_at", e.target.value)}
            />
          </Field>
        </div>
        <ListEditor
          items={form.stakeholders}
          onChange={(value) => setField("stakeholders", value)}
          fields={STAKEHOLDER_FIELDS}
          addLabel="Add person"
          blank={{ name: "", role: "", responsibility: "" }}
        />
      </Section>

      <Section
        title="Assumptions still to confirm"
        description="Anything this documentation relies on that no one has confirmed yet, and who can confirm it."
      >
        <ListEditor
          items={form.assumptions}
          onChange={(value) => setField("assumptions", value)}
          fields={ASSUMPTION_FIELDS}
          addLabel="Add assumption"
          blank={{ assumption: "", impact_if_wrong: "", confirm_with: "" }}
        />
      </Section>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} className="bg-[#0202ff] hover:bg-[#0101dd]">
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save scope
        </Button>
      </div>

      {!form.boundary_summary && (
        <div className="flex items-start gap-2 rounded-xl border border-dashed border-gray-300 px-3.5 py-3 text-[12.5px] text-gray-500">
          <Compass className="mt-0.5 h-4 w-4 flex-shrink-0" />
          The boundary summary is still empty, so the readiness index will report the scope as incomplete.
        </div>
      )}
    </ComplianceShell>
  );
}

export default function ComplianceScopePage() {
  return (
    <ComplianceGate>
      <ScopeBody />
    </ComplianceGate>
  );
}
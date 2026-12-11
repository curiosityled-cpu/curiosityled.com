import React from "react";
import { Button } from "@/components/ui/button";
import { Printer, Loader2 } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import StatusPill from "@/components/compliance/StatusPill";
import useComplianceSnapshot from "@/lib/compliance/useComplianceSnapshot";
import { SOC2_CRITERIA, ISO_ANNEX_A, ISO42001_ANNEX_A, SOA_STANDARDS } from "@/lib/compliance/frameworks";

function Section({ number, title, children }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-2 border-b border-gray-200 pb-1.5 text-[13px] font-bold uppercase tracking-[0.06em] text-gray-500">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}

function Empty({ children }) {
  return <p className="text-[12px] italic text-gray-400">{children}</p>;
}

function Table({ head, rows, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-gray-50 text-left">
            {head.map((cell) => (
              <th key={cell} className="px-2 py-1.5 font-semibold text-gray-600">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-gray-100 align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-2 py-1.5 text-gray-700">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PackageBody() {
  const {
    scope, controls, evidence, gaps, policies, risks, auditRequests, soa, readiness, loading, error,
  } = useComplianceSnapshot();

  if (loading) {
    return (
      <ComplianceShell title="Readiness package" subtitle="Assembling the package…" showNote={false}>
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </ComplianceShell>
    );
  }

  const openGaps = gaps.filter((gap) => !["resolved", "accepted"].includes(gap.status));
  // Each ISO standard has its own Statement: a clause and an Annex A control can
  // share a reference, so they are summarised apart.
  const soaByStandard = SOA_STANDARDS.map((standard) => {
    const rows = soa.filter((entry) => (entry.framework || "iso27001") === standard.id);
    return {
      ...standard,
      total: rows.length,
      decided: rows.filter((r) => r.applicable && r.applicable !== "undetermined").length,
      themes: standard.themes
        .map((theme) => {
          const themeRows = rows.filter((entry) => entry.theme === theme.key);
          return {
            theme: theme.label,
            total: themeRows.length,
            applicable: themeRows.filter((r) => r.applicable === "applicable").length,
            excluded: themeRows.filter((r) => r.applicable === "not_applicable").length,
            undetermined: themeRows.filter(
              (r) => !r.applicable || r.applicable === "undetermined"
            ).length,
          };
        })
        .filter((row) => row.total > 0),
      excluded: rows.filter((r) => r.applicable === "not_applicable"),
    };
  });

  return (
    <ComplianceShell
      title="Readiness package"
      subtitle="Everything an auditor needs in one document, assembled from the registers as they stand right now."
      action={
        <Button onClick={() => window.print()} variant="outline" className="print:hidden">
          <Printer className="mr-1.5 h-4 w-4" />
          Print or save as PDF
        </Button>
      }
      showNote={false}
    >
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
        <header className="border-b border-gray-200 pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-500">
            Compliance readiness package
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">
            {scope?.title || "Curiosity Led application"}
          </h1>
          <p className="mt-1 text-[12px] text-gray-500">
            {scope?.applies_to || "Scope not yet described"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-gray-500">
            <span>
              Status: <StatusPill value={scope?.status || "draft"} />
            </span>
            <span>
              Period:{" "}
              {scope?.audit_period_start || "not set"} to {scope?.audit_period_end || "not set"}
            </span>
            <span>Generated {new Date().toLocaleString()}</span>
          </div>
        </header>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12px] leading-relaxed text-amber-900">
          This package is working documentation prepared for readiness and auditor review. It is not a
          SOC 2 report, an ISO/IEC 27001 or ISO/IEC 42001 certificate, or an audit opinion. Items
          marked unverified have not been checked, and exclusions are decisions for the auditor and the
          organisation's management to confirm.
        </div>

        <Section number="1" title="Readiness summary">
          <p className="mb-3 text-[12px] text-gray-600">
            Documentation readiness index{" "}
            <span className="text-[15px] font-bold text-gray-900">{readiness.overall}/100</span>. A
            working measure of this file, not an audit score.
          </p>
          <Table
            head={["Dimension", "Position", "Basis"]}
            rows={readiness.dimensions.map((dimension) => [
              dimension.label,
              `${dimension.value}%`,
              dimension.detail,
            ])}
            empty="No data yet"
          />
          <div className="mt-3 grid gap-2 text-[11.5px] text-gray-600 sm:grid-cols-2">
            <p>
              SOC 2 criteria covered: <strong>{readiness.soc2.covered}</strong> of{" "}
              {readiness.soc2.total}
            </p>
            <p>
              ISO/IEC 27001 requirements covered: <strong>{readiness.iso.covered}</strong> of{" "}
              {readiness.iso.total}
            </p>
            <p>
              ISO/IEC 42001 requirements covered: <strong>{readiness.iso42001.covered}</strong> of{" "}
              {readiness.iso42001.total}
            </p>
            <p>
              Controls in register: <strong>{readiness.controls.total}</strong> ·{" "}
              {readiness.controls.verified} verified
            </p>
            <p>
              Policies approved: <strong>{readiness.policies.approved}</strong> of{" "}
              {readiness.policies.total}
            </p>
            <p>
              Evidence items: <strong>{readiness.evidence.total}</strong> ·{" "}
              {readiness.evidence.verified} verified
            </p>
            <p>
              Open gaps: <strong>{readiness.gaps.open}</strong> ·{" "}
              {readiness.gaps.bySeverity.critical} critical
            </p>
          </div>
        </Section>

        <Section number="2" title="Scope and system description">
          {scope?.boundary_summary ? (
            <p className="mb-3 whitespace-pre-line text-[12px] leading-relaxed text-gray-700">
              {scope.boundary_summary}
            </p>
          ) : (
            <Empty>The boundary summary has not been written.</Empty>
          )}

          <h3 className="mt-3 mb-1 text-[12px] font-semibold text-gray-900">Systems in scope</h3>
          <Table
            head={["System", "Type", "Accountable"]}
            rows={(scope?.in_scope_systems || []).map((system) => [
              system.name || "—",
              system.type || "—",
              system.owner || "—",
            ])}
            empty="No systems recorded"
          />

          <h3 className="mt-3 mb-1 text-[12px] font-semibold text-gray-900">Out of scope</h3>
          <Table
            head={["Item", "Rationale"]}
            rows={(scope?.out_of_scope || []).map((item) => [
              item.item || "—",
              item.rationale || "—",
            ])}
            empty="No exclusions recorded"
          />

          <h3 className="mt-3 mb-1 text-[12px] font-semibold text-gray-900">Data categories</h3>
          <Table
            head={["Category", "Sensitivity", "Retention"]}
            rows={(scope?.data_categories || []).map((item) => [
              item.name || "—",
              item.sensitivity || "—",
              item.retention || "—",
            ])}
            empty="No data categories recorded"
          />

          <h3 className="mt-3 mb-1 text-[12px] font-semibold text-gray-900">Third-party dependencies</h3>
          <Table
            head={["Name", "Category", "Assurance"]}
            rows={(scope?.dependencies || []).map((item) => [
              item.name || "—",
              item.category || "—",
              item.assurance || "none recorded",
            ])}
            empty="No dependencies recorded"
          />

          <h3 className="mt-3 mb-1 text-[12px] font-semibold text-gray-900">Assumptions to confirm</h3>
          <Table
            head={["Assumption", "If wrong", "Confirm with"]}
            rows={(scope?.assumptions || []).map((item) => [
              item.assumption || "—",
              item.impact_if_wrong || "—",
              item.confirm_with || "—",
            ])}
            empty="No assumptions recorded"
          />
        </Section>

        <Section number="3" title="Control index">
          <Table
            head={["Ref", "Control", "Status", "SOC 2", "ISO/IEC 27001", "ISO/IEC 42001"]}
            rows={controls.map((control) => {
              const mappings = control.framework_mappings || [];
              return [
                control.control_ref,
                control.title,
                <StatusPill value={control.implementation_status} />,
                mappings.filter((m) => m.framework === "soc2").map((m) => m.ref).join(", ") || "—",
                mappings.filter((m) => m.framework === "iso27001").map((m) => m.ref).join(", ") || "—",
                mappings.filter((m) => m.framework === "iso42001").map((m) => m.ref).join(", ") || "—",
              ];
            })}
            empty="The control register is empty"
          />
          <p className="mt-2 text-[11px] text-gray-500">
            {SOC2_CRITERIA.length} SOC 2 criteria, {ISO_ANNEX_A.length} ISO/IEC 27001 Annex A controls
            and {ISO42001_ANNEX_A.length} ISO/IEC 42001 AI controls are in the reference set used for
            coverage.
          </p>
        </Section>

        <Section number="4" title="Evidence index">
          <Table
            head={["Ref", "Evidence", "Type", "Produced by", "Verification"]}
            rows={evidence.map((item) => [
              item.evidence_ref || "—",
              item.title,
              (item.evidence_type || "").replace(/_/g, " "),
              (item.source || "").replace(/_/g, " "),
              <StatusPill value={item.verification_status} />,
            ])}
            empty="No evidence recorded"
          />
        </Section>

        <Section number="5" title="Risk register">
          <Table
            head={["Ref", "Risk", "Inherent", "Residual", "Treatment", "Owner"]}
            rows={risks.map((risk) => [
              risk.risk_ref || "—",
              risk.title,
              risk.inherent_score ?? "—",
              risk.residual_score ?? "—",
              risk.treatment || "—",
              risk.owner_email || "—",
            ])}
            empty="No risks recorded"
          />
        </Section>

        <Section number="6" title="Open gaps">
          <Table
            head={["Ref", "Gap", "Severity", "Status", "Owner", "Due"]}
            rows={openGaps.map((gap) => [
              gap.gap_ref || "—",
              gap.title,
              <StatusPill value={gap.severity} />,
              <StatusPill value={gap.status} />,
              gap.owner_email || "—",
              gap.due_date || "—",
            ])}
            empty="No open gaps"
          />
        </Section>

        <Section number="7" title="Statement of Applicability (draft)">
          {soaByStandard.map((standard) => (
            <div key={standard.id} className="mb-5 last:mb-0">
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-gray-900">{standard.label}</h3>
                <span className="text-[11px] text-gray-500">
                  {standard.decided} of {standard.total} lines decided
                </span>
              </div>
              <Table
                head={["Part of the standard", "Lines", "Applicable", "Excluded", "Undetermined"]}
                rows={standard.themes.map((row) => [
                  row.theme,
                  row.total,
                  row.applicable,
                  row.excluded,
                  row.undetermined,
                ])}
                empty="This Statement has not been started"
              />
              <h4 className="mt-3 mb-1 text-[11.5px] font-semibold text-gray-700">
                Excluded controls
              </h4>
              <Table
                head={["Ref", "Control", "Justification"]}
                rows={standard.excluded.map((entry) => [
                  entry.annex_ref,
                  entry.title,
                  entry.justification || "no justification recorded",
                ])}
                empty="No exclusions recorded"
              />
            </div>
          ))}
        </Section>

        <Section number="8" title="Auditor requests">
          <Table
            head={["Ref", "Request", "Status", "Due"]}
            rows={auditRequests.map((item) => [
              item.request_ref || "—",
              item.title,
              <StatusPill value={item.status} />,
              item.due_date || "—",
            ])}
            empty="No requests recorded"
          />
        </Section>

        <Section number="9" title="Policies">
          <Table
            head={["Ref", "Policy", "Version", "Status", "Approver"]}
            rows={policies.map((policy) => [
              policy.policy_ref || "—",
              policy.title,
              policy.version || "—",
              <StatusPill value={policy.status} />,
              policy.approver_email || "—",
            ])}
            empty="No policies drafted"
          />
        </Section>

        <footer className="border-t border-gray-200 pt-3 text-[11px] text-gray-500">
          Prepared from the Curiosity Led compliance registers. Regenerate this package after any
          change to the registers; a printed copy goes out of date the moment a control, evidence item
          or gap is updated.
        </footer>
      </div>
    </ComplianceShell>
  );
}

export default function CompliancePackage() {
  return (
    <ComplianceGate>
      <PackageBody />
    </ComplianceGate>
  );
}
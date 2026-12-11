import React from "react";
import {
  Compass, ShieldCheck, ScrollText, FolderCheck,
  AlertTriangle, ListChecks, Table2, ClipboardList,
} from "lucide-react";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ReadinessIndexCard from "@/components/compliance/ReadinessIndexCard";
import FrameworkCoverageCard from "@/components/compliance/FrameworkCoverageCard";
import RegisterTile from "@/components/compliance/RegisterTile";
import AuditorQuestionList from "@/components/compliance/AuditorQuestionList";
import useComplianceSnapshot from "@/lib/compliance/useComplianceSnapshot";
import { auditorQuestions } from "@/lib/compliance/readiness";

function HubBody() {
  const snapshot = useComplianceSnapshot();
  const { readiness, loading, error, risks, auditRequests } = snapshot;

  if (loading) {
    return (
      <ComplianceShell title="Compliance readiness" subtitle="Loading the registers…" showNote={false}>
        <div className="grid gap-4">
          <div className="h-48 animate-pulse rounded-2xl border border-gray-200 bg-white" />
          <div className="h-40 animate-pulse rounded-2xl border border-gray-200 bg-white" />
        </div>
      </ComplianceShell>
    );
  }

  // A risk under monitoring has its treatment in place and is being watched,
  // so it is not an untreated risk.
  const TREATMENT_COMPLETE = new Set(["treated", "monitoring", "closed"]);
  const openRisks = (risks || []).filter((r) => !TREATMENT_COMPLETE.has(r.status)).length;
  const risksWithoutOwner = (risks || []).filter((r) => !r.owner_email).length;
  const outstandingRequests = (auditRequests || []).filter(
    (r) => r.status === "outstanding" || r.status === "in_progress"
  ).length;
  const severeGaps = readiness.gaps.bySeverity.critical + readiness.gaps.bySeverity.high;

  const tiles = [
    {
      icon: Compass,
      label: "Audit scope",
      value: readiness.scopeReady ? "Recorded" : "Incomplete",
      detail: "Boundary, systems, data categories",
      path: "/compliance/scope",
      tone: readiness.scopeReady ? "ready" : "attention",
    },
    {
      icon: ShieldCheck,
      label: "Control register",
      value: `${readiness.controls.total} controls`,
      detail: `${readiness.controls.implemented} implemented · ${readiness.controls.verified} verified`,
      path: "/compliance/controls",
      tone: "gray",
    },
    {
      icon: ScrollText,
      label: "Policies",
      value: `${readiness.policies.approved} of ${readiness.policies.total} approved`,
      detail: `${readiness.policies.draft} in draft or review`,
      path: "/compliance/policies",
      tone: readiness.policies.total && readiness.policies.approved === readiness.policies.total ? "ready" : "gray",
    },
    {
      icon: FolderCheck,
      label: "Evidence index",
      value: `${readiness.evidence.total} items`,
      detail: `${readiness.evidence.verified} verified · ${readiness.evidence.stale} stale`,
      path: "/compliance/evidence",
      tone: readiness.evidence.stale ? "attention" : "gray",
    },
    {
      icon: AlertTriangle,
      label: "Risk register",
      value: `${(risks || []).length} risks`,
      detail: `${openRisks} without completed treatment · ${risksWithoutOwner} without an owner`,
      path: "/compliance/risks",
      tone: "gray",
    },
    {
      icon: ListChecks,
      label: "Open gaps",
      value: `${readiness.gaps.open} open`,
      detail: `${readiness.gaps.bySeverity.critical} critical · ${readiness.gaps.bySeverity.high} high`,
      path: "/compliance/gaps",
      tone: severeGaps ? "attention" : "ready",
    },
    {
      icon: Table2,
      label: "Statement of Applicability",
      value: `${readiness.soa.decided} of ${readiness.soa.total}`,
      detail: `${readiness.soaByFramework.iso27001.decided}/${readiness.soaByFramework.iso27001.total} ISO 27001 · ${readiness.soaByFramework.iso42001.decided}/${readiness.soaByFramework.iso42001.total} ISO 42001`,
      path: "/compliance/soa",
      tone: readiness.soa.total && readiness.soa.decided === readiness.soa.total ? "ready" : "gray",
    },
    {
      icon: ClipboardList,
      label: "Auditor requests",
      value: `${outstandingRequests} outstanding`,
      detail: `${(auditRequests || []).length} requests recorded`,
      path: "/compliance/audit",
      tone: outstandingRequests ? "attention" : "gray",
    },
  ];

  return (
    <ComplianceShell
      title="Compliance readiness"
      subtitle="SOC 2, ISO/IEC 27001:2022 and ISO/IEC 42001:2023 documentation for the Curiosity Led application scope."
    >
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700">
          {error}
        </div>
      )}

      <ReadinessIndexCard readiness={readiness} />

      <div className="grid gap-4 lg:grid-cols-3">
        <FrameworkCoverageCard framework="soc2" coverage={readiness.soc2} />
        <FrameworkCoverageCard framework="iso27001" coverage={readiness.iso} />
        <FrameworkCoverageCard framework="iso42001" coverage={readiness.iso42001} />
      </div>

      <div>
        <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-gray-500">
          The file
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <RegisterTile key={tile.path} {...tile} />
          ))}
        </div>
      </div>

      <AuditorQuestionList items={auditorQuestions(readiness)} />
    </ComplianceShell>
  );
}

export default function ComplianceHub() {
  return (
    <ComplianceGate>
      <HubBody />
    </ComplianceGate>
  );
}
/**
 * Readiness maths for the compliance workspace.
 *
 * Everything here describes the documentation, not the company. A control is
 * "verified" only when its implementation status says so or an auditor has
 * reviewed it. A framework requirement is "covered" only when a control in the
 * register maps to it. Nothing in this file asserts compliance.
 */
import {
  SOC2_CRITERIA,
  ISO_ANNEX_A,
  ISO_CLAUSES,
  ISO42001_ANNEX_A,
  ISO42001_CLAUSES,
} from "./frameworks";

const IMPLEMENTED = new Set(["implemented", "operating", "verified"]);
const CLOSED_GAP = new Set(["resolved", "accepted"]);
const DAY = 24 * 60 * 60 * 1000;

export function isImplemented(control) {
  return IMPLEMENTED.has(control?.implementation_status);
}

export function isVerified(control) {
  return (
    control?.implementation_status === "verified" ||
    control?.verification_status === "auditor_reviewed"
  );
}

export function isApplicable(control) {
  return control?.implementation_status !== "not_applicable";
}

export function daysSince(value) {
  if (!value) return null;
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return null;
  return Math.floor((Date.now() - then) / DAY);
}

export function isStale(value, maxDays = 365) {
  const age = daysSince(value);
  return age !== null && age > maxDays;
}

/** Requirement refs that at least one control maps to, for one framework. */
export function mappedRefs(controls, framework) {
  const set = new Set();
  (controls || []).forEach((control) => {
    (control?.framework_mappings || []).forEach((mapping) => {
      if (mapping?.framework === framework && mapping?.ref) set.add(mapping.ref);
    });
  });
  return set;
}

export function soc2Coverage(controls) {
  const refs = mappedRefs(controls, "soc2");
  const covered = SOC2_CRITERIA.filter((c) => refs.has(c.ref));
  return { covered: covered.length, total: SOC2_CRITERIA.length, coveredRefs: new Set(covered.map((c) => c.ref)) };
}

export function isoCoverage(controls) {
  const refs = mappedRefs(controls, "iso27001");
  const annex = ISO_ANNEX_A.filter((c) => refs.has(c.ref));
  const clauses = ISO_CLAUSES.filter((c) => refs.has(c.ref));
  return {
    annexCovered: annex.length,
    annexTotal: ISO_ANNEX_A.length,
    clauseCovered: clauses.length,
    clauseTotal: ISO_CLAUSES.length,
    covered: annex.length + clauses.length,
    total: ISO_ANNEX_A.length + ISO_CLAUSES.length,
    coveredRefs: new Set([...annex, ...clauses].map((c) => c.ref)),
  };
}

export function iso42001Coverage(controls) {
  const refs = mappedRefs(controls, "iso42001");
  const annex = ISO42001_ANNEX_A.filter((c) => refs.has(c.ref));
  const clauses = ISO42001_CLAUSES.filter((c) => refs.has(c.ref));
  return {
    annexCovered: annex.length,
    annexTotal: ISO42001_ANNEX_A.length,
    clauseCovered: clauses.length,
    clauseTotal: ISO42001_CLAUSES.length,
    covered: annex.length + clauses.length,
    total: ISO42001_ANNEX_A.length + ISO42001_CLAUSES.length,
    coveredRefs: new Set([...annex, ...clauses].map((c) => c.ref)),
  };
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function computeReadiness({
  controls = [],
  evidence = [],
  gaps = [],
  policies = [],
  soa = [],
  scope = null,
} = {}) {
  const applicable = controls.filter(isApplicable);
  const totalControls = applicable.length;
  const implemented = applicable.filter(isImplemented).length;
  const verifiedControls = applicable.filter(isVerified).length;

  // Which controls have at least one verified piece of evidence pointing at them
  const verifiedEvidenceRefs = new Set();
  evidence.forEach((item) => {
    if (item?.verification_status === "verified") {
      (item.control_refs || []).forEach((ref) => verifiedEvidenceRefs.add(ref));
    }
  });
  const controlsWithVerifiedEvidence = applicable.filter((c) =>
    verifiedEvidenceRefs.has(c.control_ref)
  ).length;
  const controlsWithoutEvidence = applicable.filter(
    (c) => !evidence.some((e) => (e.control_refs || []).includes(c.control_ref))
  ).length;

  const staleEvidence = evidence.filter(
    (e) => e?.verification_status !== "verified" && isStale(e?.period_end || e?.collected_at, 365)
  ).length;
  const verifiedEvidence = evidence.filter((e) => e?.verification_status === "verified").length;

  const soc2 = soc2Coverage(controls);
  const iso = isoCoverage(controls);
  const iso42001 = iso42001Coverage(controls);

  const openGaps = gaps.filter((g) => !CLOSED_GAP.has(g?.status));
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  openGaps.forEach((g) => {
    if (bySeverity[g.severity] !== undefined) bySeverity[g.severity] += 1;
  });
  const resolvedGaps = gaps.length - openGaps.length;

  const approvedPolicies = policies.filter((p) => p?.status === "approved").length;

  // Each standard has its own Statement of Applicability. Lines saved before the
  // framework field existed belong to ISO/IEC 27001, which is what they were.
  const soaFor = (framework) => {
    const rows = soa.filter((s) => (s?.framework || "iso27001") === framework);
    return {
      total: rows.length,
      decided: rows.filter((s) => s?.applicable && s.applicable !== "undetermined").length,
      applicable: rows.filter((s) => s?.applicable === "applicable").length,
    };
  };
  const soaByFramework = { iso27001: soaFor("iso27001"), iso42001: soaFor("iso42001") };

  const soaDecided = soa.filter((s) => s?.applicable && s.applicable !== "undetermined").length;
  const soaApplicable = soa.filter((s) => s?.applicable === "applicable").length;

  const dimensions = [
    {
      key: "designed",
      label: "Controls designed",
      value: pct(implemented, totalControls),
      detail: `${implemented} of ${totalControls} controls implemented or operating`,
    },
    {
      key: "evidenced",
      label: "Controls evidenced",
      value: pct(controlsWithVerifiedEvidence, totalControls),
      detail: `${controlsWithVerifiedEvidence} of ${totalControls} controls have verified evidence`,
    },
    {
      key: "mapped",
      label: "Requirements mapped",
      value: pct(
        soc2.covered + iso.covered + iso42001.covered,
        soc2.total + iso.total + iso42001.total
      ),
      detail: `${soc2.covered + iso.covered + iso42001.covered} of ${
        soc2.total + iso.total + iso42001.total
      } requirements have a mapped control`,
    },
    {
      key: "remediated",
      label: "Gaps closed",
      value: gaps.length ? pct(resolvedGaps, gaps.length) : 100,
      detail: gaps.length
        ? `${resolvedGaps} of ${gaps.length} recorded gaps resolved or accepted`
        : "No gaps recorded yet",
    },
  ];

  const overall = Math.round(
    dimensions.reduce((sum, d) => sum + d.value, 0) / dimensions.length
  );

  const scopeReady = Boolean(
    scope &&
      scope.boundary_summary &&
      (scope.in_scope_systems || []).length &&
      (scope.data_categories || []).length
  );

  return {
    overall,
    dimensions,
    scopeReady,
    controls: {
      total: totalControls,
      implemented,
      verified: verifiedControls,
      withoutEvidence: controlsWithoutEvidence,
      notApplicable: controls.length - totalControls,
    },
    evidence: {
      total: evidence.length,
      verified: verifiedEvidence,
      stale: staleEvidence,
    },
    gaps: {
      total: gaps.length,
      open: openGaps.length,
      bySeverity,
      blocked: openGaps.filter((g) => g.status === "blocked").length,
    },
    policies: {
      total: policies.length,
      approved: approvedPolicies,
      draft: policies.filter((p) => p.status === "draft" || p.status === "in_review").length,
    },
    soc2,
    iso,
    iso42001,
    soa: {
      decided: soaDecided,
      total: soa.length,
      applicable: soaApplicable,
    },
    soaByFramework,
  };
}

/** The questions an auditor opens with, answered from the registers. */
export function auditorQuestions(readiness) {
  return [
    {
      question: "What exactly is in scope, and which data does it hold?",
      state: readiness.scopeReady ? "ready" : "missing",
      answer: readiness.scopeReady
        ? "Scope and system description recorded."
        : "The scope record is incomplete — boundary, systems or data categories are blank.",
      path: "/compliance/scope",
    },
    {
      question: "Which controls cover each SOC 2 criterion?",
      state: readiness.soc2.covered === readiness.soc2.total ? "ready" : "attention",
      answer: `${readiness.soc2.covered} of ${readiness.soc2.total} criteria have at least one mapped control.`,
      path: "/compliance/controls",
    },
    {
      question: "Which ISO/IEC 42001 requirements does a control cover?",
      state:
        readiness.iso42001.covered === readiness.iso42001.total ? "ready" : "attention",
      answer: `${readiness.iso42001.covered} of ${readiness.iso42001.total} AI management system requirements have at least one mapped control.`,
      path: "/compliance/controls",
    },
    {
      question: "Which ISO/IEC 27001 Annex A controls do you exclude, and why?",
      state:
        readiness.soaByFramework.iso27001.decided === readiness.soaByFramework.iso27001.total
          ? "ready"
          : "attention",
      answer:
        readiness.soaByFramework.iso27001.total === 0
          ? "No ISO/IEC 27001 Statement of Applicability started."
          : `${readiness.soaByFramework.iso27001.decided} of ${readiness.soaByFramework.iso27001.total} entries decided.`,
      path: "/compliance/soa",
    },
    {
      question: "Which AI controls do you exclude, and why?",
      state:
        readiness.soaByFramework.iso42001.decided === readiness.soaByFramework.iso42001.total
          ? "ready"
          : "attention",
      answer:
        readiness.soaByFramework.iso42001.total === 0
          ? "No ISO/IEC 42001 Statement of Applicability started."
          : `${readiness.soaByFramework.iso42001.decided} of ${readiness.soaByFramework.iso42001.total} entries decided.`,
      path: "/compliance/soa",
    },
    {
      question: "What evidence proves these controls operated through the period?",
      state: readiness.controls.withoutEvidence === 0 ? "ready" : "attention",
      answer: `${readiness.controls.withoutEvidence} controls have no evidence attached; ${readiness.evidence.stale} items are unverified and out of date.`,
      path: "/compliance/evidence",
    },
    {
      question: "What is open, how severe is it, and who owns it?",
      state: readiness.gaps.bySeverity.critical + readiness.gaps.bySeverity.high > 0 ? "attention" : "ready",
      answer: `${readiness.gaps.open} open gaps — ${readiness.gaps.bySeverity.critical} critical, ${readiness.gaps.bySeverity.high} high.`,
      path: "/compliance/gaps",
    },
    {
      question: "Who approved the policies, and when are they next reviewed?",
      state:
        readiness.policies.total > 0 && readiness.policies.approved === readiness.policies.total
          ? "ready"
          : "attention",
      answer:
        readiness.policies.total === 0
          ? "No policies drafted yet."
          : `${readiness.policies.approved} of ${readiness.policies.total} policies approved.`,
      path: "/compliance/policies",
    },
  ];
}
import { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { computeReadiness } from "./readiness";

const EMPTY = {
  scope: null,
  controls: [],
  evidence: [],
  gaps: [],
  policies: [],
  risks: [],
  auditRequests: [],
  soa: [],
};

async function loadAll(entity, sort = "-created_date", limit = 500) {
  const result = await entity.list({ sort, limit });
  return result?.items || [];
}

/**
 * Reads every register once and derives the readiness view from what is actually
 * stored. Nothing here is computed from a default or a placeholder: an empty
 * register reads as empty.
 */
export default function useComplianceSnapshot() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [scopes, controls, evidence, gaps, policies, risks, requests, soa] = await Promise.all([
        loadAll(base44.entities.ComplianceScope),
        loadAll(base44.entities.ComplianceControl),
        loadAll(base44.entities.ComplianceEvidence),
        loadAll(base44.entities.ComplianceGap),
        loadAll(base44.entities.CompliancePolicy),
        loadAll(base44.entities.ComplianceRisk),
        loadAll(base44.entities.ComplianceAuditRequest),
        loadAll(base44.entities.ComplianceSoaEntry, "display_order", 500),
      ]);
      setData({
        scope: scopes[0] || null,
        controls,
        evidence,
        gaps,
        policies,
        risks,
        auditRequests: requests,
        soa,
      });
    } catch (err) {
      setError(err?.message || "The compliance registers could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const readiness = useMemo(() => computeReadiness(data), [data]);

  return { ...data, readiness, loading, error, reload: load };
}
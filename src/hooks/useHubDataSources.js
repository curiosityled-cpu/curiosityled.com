import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * useHubDataSources — the Hub's real source list for the active tenant.
 *
 * One server call returns what is actually connected: platform-native record
 * sets plus external connections, each with its own provenance. The browser
 * never assembles this itself, so a figure cannot be shown without the source
 * that produced it — and a simulated source can never be invented here.
 */
export default function useHubDataSources(clientId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke(
        "getHubDataSources",
        clientId ? { client_id: clientId } : {}
      );
      const payload = res?.data || null;
      if (payload?.error) {
        setError(payload.error);
        setData(null);
      } else {
        setData(payload);
      }
    } catch (e) {
      setError(e?.message || "Could not read connected sources");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, refresh: load };
}
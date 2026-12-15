import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * useLihConfiguration — the active tenant's Hub interpretation settings.
 *
 * Read from the server, never assumed in the browser: the same thresholds must
 * apply to the cards, to the briefing and to the setup screen. If the read is
 * refused or fails, the conservative defaults are used and nothing is claimed
 * about the organisation.
 */
const DEFAULTS = {
  me_benchmark_pct: 75,
  me_watch_pct: 65,
  min_assessments_for_briefing: 5,
  minimum_group_size: 5,
  context_note: "",
};

export default function useLihConfiguration(clientId) {
  const [state, setState] = useState({
    config: DEFAULTS,
    review: null,
    synthetic: false,
    canEdit: false,
    clientName: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("lihConfiguration", {
        action: "read",
        client_id: clientId || undefined,
      });
      const payload = res?.data || {};
      if (payload.error) throw new Error(payload.error);
      setState({
        config: { ...DEFAULTS, ...(payload.config || {}) },
        review: payload.review || null,
        synthetic: payload.synthetic === true,
        canEdit: payload.can_edit === true,
        clientName: payload.client_name || null,
      });
    } catch (e) {
      setError(e?.message || "Could not read Hub setup");
      setState((prev) => ({ ...prev, config: DEFAULTS, canEdit: false }));
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(
    async (values) => {
      const res = await base44.functions.invoke("lihConfiguration", {
        action: "save",
        client_id: clientId || undefined,
        values,
      });
      const payload = res?.data || {};
      if (payload.error) throw new Error(payload.error);
      setState((prev) => ({
        ...prev,
        config: { ...DEFAULTS, ...(payload.config || {}) },
        review: payload.review || prev.review,
      }));
      return payload;
    },
    [clientId]
  );

  return { ...state, loading, error, save, refresh: load };
}
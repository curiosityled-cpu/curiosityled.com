import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useClient } from "@/components/contexts/ClientContext";

/**
 * One read of the Homebase console, plus one command channel.
 *
 * The console always follows the organisation the app is working in: the
 * selected client is sent with every call, so a Platform Admin looking at Go
 * Flat Bridge reads and writes Go Flat Bridge's connection — never their own
 * home client's.
 *
 * Every change goes through homebaseConnectionCommand and then re-reads, so the
 * screen never shows a state the server did not confirm.
 */
export default function useHomebase() {
  const { activeClientId, homeClientId, loading: contextLoading } = useClient();
  const clientId = activeClientId || homeClientId;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!clientId) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await base44.functions.invoke("homebaseIntegrationOverview", {
        client_id: clientId,
      });
      setData(response.data);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Could not load the Homebase connection."
      );
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    if (contextLoading) return;
    load();
  }, [contextLoading, load]);

  const command = useCallback(
    async (payload) => {
      const response = await base44.functions.invoke("homebaseConnectionCommand", {
        ...(payload || {}),
        client_id: clientId,
      });
      await load();
      return response.data;
    },
    [clientId, load]
  );

  return { data, loading, error, reload: load, command };
}
import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * One read of the Homebase console, plus one command channel.
 *
 * Every change goes through homebaseConnectionCommand and then re-reads, so the
 * screen never shows a state the server did not confirm.
 */
export default function useHomebase() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await base44.functions.invoke("homebaseIntegrationOverview", {});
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
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const command = useCallback(
    async (payload) => {
      const response = await base44.functions.invoke("homebaseConnectionCommand", payload);
      await load();
      return response.data;
    },
    [load]
  );

  return { data, loading, error, reload: load, command };
}
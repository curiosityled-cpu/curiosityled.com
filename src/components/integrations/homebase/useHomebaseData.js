import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useClient } from "@/components/contexts/ClientContext";

/**
 * Reads one slice of a client's Homebase data.
 *
 * The organisation the app is working in is sent with every page request, so the
 * roster and labor shown belong to the client in the switcher rather than to the
 * viewer's own membership. The server still refuses any client the caller may
 * not act on.
 */
export default function useHomebaseData(scope, params) {
  const { activeClientId, homeClientId, loading: contextLoading } = useClient();
  const clientId = activeClientId || homeClientId;
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const key = JSON.stringify(params || {});

  const fetchPage = useCallback(
    async (nextCursor) => {
      if (!clientId) return;
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const response = await base44.functions.invoke("homebaseData", {
          scope,
          client_id: clientId,
          ...(params || {}),
          ...(nextCursor ? { cursor: nextCursor } : {}),
        });
        if (id !== requestId.current) return;
        const payload = response.data || {};
        setItems((prev) => (nextCursor ? [...prev, ...(payload.items || [])] : payload.items || []));
        setSummary(payload.summary || null);
        setTotal(payload.total || 0);
        setCursor(payload.next_cursor || null);
        setHasMore(!!payload.has_more);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err?.response?.data?.message || "Could not load this data.");
        if (!nextCursor) {
          setItems([]);
          setSummary(null);
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [scope, key, clientId]
  );

  useEffect(() => {
    if (contextLoading) return;
    if (!clientId) {
      setItems([]);
      setSummary(null);
      setLoading(false);
      return;
    }
    setItems([]);
    setCursor(null);
    setHasMore(false);
    fetchPage(null);
  }, [fetchPage, contextLoading, clientId]);

  return {
    items,
    summary,
    total,
    loading,
    error,
    hasMore,
    loadMore: () => cursor && fetchPage(cursor),
    reload: () => fetchPage(null),
  };
}
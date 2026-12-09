import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * Reads one slice of a client's Homebase data. Each call is tenant-scoped on the
 * server, so the browser never names a tenant.
 */
export default function useHomebaseData(scope, params) {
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
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const response = await base44.functions.invoke("homebaseData", {
          scope,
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
    [scope, key]
  );

  useEffect(() => {
    setItems([]);
    setCursor(null);
    setHasMore(false);
    fetchPage(null);
  }, [fetchPage]);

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
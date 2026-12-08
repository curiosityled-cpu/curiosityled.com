import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const EMPTY = { tiers: [], tracks: [], title_mappings: [] };

/**
 * Loads several tenants' role taxonomies in one query, keyed by client id, so a
 * cross-client list can show each person's alignment without a request per row.
 */
export default function useAlignmentTaxonomies(clientIds = []) {
  const [byClient, setByClient] = useState({});
  const key = [...new Set((clientIds || []).filter(Boolean))].sort().join(",");

  useEffect(() => {
    if (!key) {
      setByClient({});
      return;
    }
    let cancelled = false;
    base44.entities.RoleTaxonomy
      .filter({ client_id: { $in: key.split(",") } }, null, 200)
      .then((rows) => {
        if (cancelled) return;
        const list = Array.isArray(rows) ? rows : rows?.items || [];
        const next = {};
        list.forEach((record) => {
          if (!record?.client_id) return;
          next[record.client_id] = {
            tiers: record.tiers || [],
            tracks: record.tracks || [],
            title_mappings: record.title_mappings || [],
          };
        });
        setByClient(next);
      })
      .catch(() => {
        if (!cancelled) setByClient({});
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  const taxonomyFor = (clientId) => byClient[clientId] || EMPTY;

  return { byClient, taxonomyFor };
}
import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const KEY = "cl_teams_access";

function readCache(email) {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.email === email ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Whether the signed-in person may manage their organisation's Teams connection.
 * Asked once per session and cached, because the navigation needs the answer on
 * every page. The server still re-checks on every request, so a revoked grant
 * stops working immediately even if this answer is stale.
 */
export default function useTeamsAccess(email) {
  const [access, setAccess] = useState(() => (email ? readCache(email) : null));

  useEffect(() => {
    if (!email) return;
    const cached = readCache(email);
    if (cached) {
      setAccess(cached);
      return;
    }

    let cancelled = false;
    base44.functions
      .invoke("teamsAccessCheck", {})
      .then((response) => {
        const value = { email, canManage: !!response.data?.canManage };
        try {
          sessionStorage.setItem(KEY, JSON.stringify(value));
        } catch {
          /* storage unavailable — the answer is simply re-asked next page */
        }
        if (!cancelled) setAccess(value);
      })
      .catch(() => {
        if (!cancelled) setAccess({ email, canManage: false });
      });

    return () => {
      cancelled = true;
    };
  }, [email]);

  return access;
}
/**
 * useTeamRead — the team's measures beside the viewer's own.
 *
 * The Lead page is about the person reading it, but a manager needs their
 * team's numbers in the same place. This reads the team rollup once (the same
 * query the page already makes, so React Query shares the one call) and shapes
 * the aggregates the cards can show. Only aggregates come back: a person's
 * check-in answers stay private to them.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useActiveClientId } from "@/components/contexts/ClientContext";

export default function useTeamRead() {
  const { user } = useAuth();
  const activeClientId = useActiveClientId();

  const { data: rollup = null } = useQuery({
    queryKey: ["teamRollup", user?.email, activeClientId],
    queryFn: async () => {
      try {
        const res = await base44.functions.invoke(
          "getTeamRollup",
          activeClientId ? { client_id: activeClientId } : {}
        );
        return res.data || null;
      } catch {
        return null;
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  const teamRead = useMemo(() => {
    if (!rollup || !(rollup.scope_size > 0)) return null;
    const agg = rollup.aggregates || {};
    const members = rollup.members || [];
    const lastCheckIn = members
      .map((m) => m?.checkins?.last_submitted)
      .filter(Boolean)
      .sort()
      .pop() || null;
    return {
      people: rollup.scope_size,
      participation: agg.checkins?.participation_pct ?? 0,
      checkins: agg.checkins?.total_submitted ?? 0,
      goalsDone: agg.goals?.completed ?? 0,
      goalsTotal: agg.goals?.total ?? 0,
      goalsPct: agg.goals?.completion_pct ?? 0,
      assessments: agg.assessments?.count ?? 0,
      assessmentPct: agg.assessments?.avg_overall_pct ?? null,
      journeys: agg.journeys?.enrolled ?? 0,
      kpis: agg.kpis || [],
      lastCheckIn,
    };
  }, [rollup]);

  return { rollup, teamRead };
}
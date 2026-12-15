import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import DecisionFollowThrough from "@/components/intelligence/DecisionFollowThrough";

/**
 * OrgFollowThroughCard — feeds Decision & Follow-Through from the
 * organisational actions an HRBP has actually logged.
 *
 * The card used to render with no data source, so it could only ever show its
 * empty state. Interventions are the actions the organisation has taken, and
 * they carry the signal they were raised against, so the card can say what was
 * tried and whether an outcome has been recorded yet — never that the signal
 * improved, which this data cannot establish.
 */

const TYPE_LABELS = {
  nudge: "Nudge",
  coaching_conversation: "Coaching conversation",
  workload_rebalance: "Workload rebalance",
  role_clarification: "Role clarification",
  check_in: "Check-in",
  escalation: "Escalation",
};

const SIGNAL_LABELS = {
  overload_rising: "overload rising",
  performance_decline: "performance decline",
  confidence_declining: "confidence declining",
  engagement_drop: "engagement drop",
  learning_stall: "learning stall",
};

const humanise = (value, map) =>
  value ? map[value] || String(value).replace(/_/g, " ") : null;

export default function OrgFollowThroughCard({ onPromptAtreus }) {
  const activeClientId = useActiveClientId();

  const { data: actions = [] } = useQuery({
    queryKey: ["org-follow-through", activeClientId],
    queryFn: async () => {
      const rows = await base44.entities.HRBPIntervention.filter(
        activeClientId ? { client_id: activeClientId } : {},
        "-created_date",
        12
      );
      return (rows || []).map((row) => {
        const complete = row.status === "complete";
        return {
          id: row.id,
          label:
            [humanise(row.intervention_type, TYPE_LABELS), row.manager_name]
              .filter(Boolean)
              .join(" · ") || "Intervention",
          date: (row.created_date || "").slice(0, 10),
          signal: humanise(row.linked_manager_signal, SIGNAL_LABELS),
          status: complete ? "completed" : "pending",
          note: complete ? row.outcome_notes || row.notes : row.notes,
        };
      });
    },
    staleTime: 5 * 60 * 1000,
  });

  return (
    <DecisionFollowThrough actions={actions} onPromptAtreus={onPromptAtreus} />
  );
}
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, ClipboardList, Info, Plus } from "lucide-react";
import LogInterventionDialog from "./LogInterventionDialog";
import { INTERVENTION_TYPE_LABEL } from "@/lib/exposureFormat";

/**
 * Phase 7 of the Hub: the decision layer.
 *
 * A dashboard stops at "participation fell". This is the other half — what was
 * decided, who owned it, what was expected, and what actually moved. It is the
 * one artifact a competitor cannot copy from the outside, because it is built
 * from decisions this organisation actually made.
 */
const STATUS_STYLE = {
  planned: "bg-gray-100 text-gray-700 border-gray-200",
  active: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  abandoned: "bg-red-50 text-red-700 border-red-200",
};

export default function InterventionLedgerSection() {
  const clientId = useActiveClientId();
  const [logOpen, setLogOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["intervention-ledger", clientId],
    queryFn: async () => {
      const res = await base44.functions.invoke("getInterventionLedger", { client_id: clientId || undefined });
      return res?.data || null;
    },
    enabled: !!clientId,
    staleTime: 2 * 60 * 1000,
  });

  const rows = data?.interventions || [];
  const summary = data?.summary || {};

  return (
    <div className="space-y-3">
      <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
        <CardHeader className="pb-3 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#0202ff]" />
                Intervention ledger
              </CardTitle>
              <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
                What was decided, what was expected, and what actually moved. An intervention is measured against the
                14 days before it started and the 14 days after it ended — including when the answer is "nothing did".
              </p>
            </div>
            <Button size="sm" className="h-8 text-[11px] shrink-0" onClick={() => setLogOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Log intervention
            </Button>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 rounded-xl" />
              <Skeleton className="h-14 rounded-xl" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-100 bg-red-50/60 px-4 py-4 text-sm text-red-700">
              The ledger could not be loaded. Try refreshing the Hub.
            </div>
          ) : !rows.length ? (
            <div className="rounded-xl border border-dashed border-gray-200 px-5 py-8 text-center">
              <p className="text-sm font-medium text-gray-700">No interventions recorded yet</p>
              <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto leading-relaxed">
                Log the first one when you decide it, not after. The ledger is only as useful as the decisions it
                holds — and it is the only way to show a client what changed and why.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {[
                  { label: "recorded", value: summary.total ?? 0 },
                  { label: "running", value: summary.active ?? 0 },
                  { label: "measurable", value: summary.measured ?? 0 },
                  { label: "improved", value: summary.improved ?? 0 },
                  {
                    label: "avg change",
                    value: summary.avg_delta_pp == null ? "—" : `${summary.avg_delta_pp > 0 ? "+" : ""}${summary.avg_delta_pp} pts`,
                  },
                ].map((pill) => (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 text-[10px] text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-2 py-0.5"
                  >
                    <span className="font-semibold text-gray-900">{pill.value}</span>
                    {pill.label}
                  </span>
                ))}
              </div>

              <div className="space-y-1.5">
                {rows.map((row) => (
                  <div key={row.id} className="rounded-xl border border-gray-100 px-3 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-medium text-gray-900 truncate">{row.title}</p>
                          <Badge variant="outline" className={`text-[9px] ${STATUS_STYLE[row.status] || STATUS_STYLE.active}`}>
                            {row.status}
                          </Badge>
                        </div>
                        <p className="text-[10px] text-gray-500 mt-0.5">
                          {INTERVENTION_TYPE_LABEL[row.intervention_type] || row.intervention_type} ·{" "}
                          {row.scope === "account"
                            ? row.account_name || "account"
                            : row.scope === "team"
                              ? row.manager_email
                              : "whole organisation"}{" "}
                          · {row.start_date}
                          {row.end_date ? ` → ${row.end_date}` : " → running"}
                          {row.owner_email ? ` · ${row.owner_email}` : ""}
                        </p>
                        {row.hypothesis ? (
                          <p className="text-[10px] text-gray-400 mt-0.5 truncate" title={row.hypothesis}>
                            {row.hypothesis}
                          </p>
                        ) : null}
                      </div>

                      <div className="text-right shrink-0">
                        {row.measured ? (
                          <>
                            <p className="text-xs font-semibold text-gray-900 flex items-center gap-1 justify-end">
                              {row.before_pct == null ? "—" : `${row.before_pct}%`}
                              <ArrowRight className="w-3 h-3 text-gray-400" />
                              {row.after_pct == null ? "—" : `${row.after_pct}%`}
                            </p>
                            <p
                              className={`text-[10px] font-medium ${
                                (row.delta_pp || 0) > 0 ? "text-emerald-700" : (row.delta_pp || 0) < 0 ? "text-red-600" : "text-gray-500"
                              }`}
                            >
                              {row.delta_pp > 0 ? "+" : ""}
                              {row.delta_pp} pts
                              {row.expected_effect_pct != null
                                ? row.met
                                  ? " · met expectation"
                                  : ` · expected ${row.expected_effect_pct > 0 ? "+" : ""}${row.expected_effect_pct}`
                                : ""}
                            </p>
                          </>
                        ) : (
                          <p className="text-[10px] text-gray-400 max-w-[200px] leading-snug">{row.not_measured_reason}</p>
                        )}
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {row.people_in_scope} in scope · {row.metric_key === "high_load" ? "high load" : "participation"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2 text-[11px] text-gray-500 px-1 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
        <span>
          Effect is measured on participation or on the group high-load share — never on an individual answer or
          score. A change is only claimed where both windows have check-ins to compare.
        </span>
      </div>

      <LogInterventionDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}
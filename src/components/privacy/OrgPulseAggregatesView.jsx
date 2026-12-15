/**
 * OrgPulseAggregatesView — Category B privacy-safe aggregate dashboard for HR/admins.
 *
 * Shows ONLY group-level anonymized leadership intelligence signals.
 * Never shows individual manager data.
 * Enforces minimum group size (n≥5) — suppressed otherwise.
 *
 * Accessible by: Admin Level 2+, Super Administrator, Platform Admin
 */
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Shield, AlertCircle, Info, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ParticipationOnlyPanel from "@/components/privacy/ParticipationOnlyPanel";
import WellbeingCategoriesPanel from "@/components/privacy/WellbeingCategoriesPanel";

// ─── Main Component ───────────────────────────────────────────────────────────

export default function OrgPulseAggregatesView() {
  const [refreshKey, setRefreshKey] = useState(0);
  // The active tenant, so the aggregates describe the organisation on screen.
  const activeClientId = useActiveClientId();

  const { data, isLoading, error } = useQuery({
    queryKey: ['org-pulse-aggregates', refreshKey, activeClientId],
    queryFn: async () => {
      const res = await base44.functions.invoke('getOrgPulseAggregates', activeClientId ? { client_id: activeClientId } : {});
      const payload = res?.data || null;
      if (payload?.error) throw new Error(payload.error);
      return payload;
    },
    staleTime: 30 * 60 * 1000,
  });

  // Only the server's own read is shown. There is no presentation fallback, so
  // every figure on screen came from this organisation's records.
  const effectiveData = data;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="w-full h-32 rounded-2xl bg-gray-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="shadow-sm border border-red-100 bg-red-50 rounded-2xl">
        <CardContent className="px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <p className="text-sm text-red-700">Failed to load aggregate data: {error.message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (effectiveData?.suppressed) {
    return (
      <ParticipationOnlyPanel
        data={effectiveData}
        onRefresh={() => setRefreshKey((k) => k + 1)}
      />
    );
  }

  if (!effectiveData?.meta) {
    return (
      <Card className="shadow-sm border border-gray-200 bg-white rounded-2xl">
        <CardContent className="px-5 py-6">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-gray-800">No wellbeing aggregates available</p>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                No check-ins or computed trends exist for this organisation yet. Aggregates appear once people
                begin checking in, and a group is only described once it reaches this organisation's minimum
                group size.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const total = effectiveData?.meta?.total_managers || 0;

  return (
    <div className="space-y-5">

      {/* Privacy header — always visible */}
      <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3">
        <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-emerald-800">Category B — Aggregated signals only</p>
          <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
            No individual manager data is shown here. All metrics represent group trends across {total} managers.
            Groups below {effectiveData?.meta?.minimum_group_size || 5} are suppressed. Individual check-in content, confidence
            history, identity friction, and reflections are always private to each manager.
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="flex-shrink-0 text-xs text-emerald-700 hover:bg-emerald-100 h-7"
          onClick={() => setRefreshKey(k => k + 1)}
        >
          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
        </Button>
      </div>

      {/* Only the question categories this organisation currently asks */}
      <WellbeingCategoriesPanel
        categories={effectiveData?.question_categories || []}
        minimumGroupSize={effectiveData?.meta?.minimum_group_size || 5}
      />

      {/* Data notice */}
      <div className="flex items-start gap-2 px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl">
        <Info className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-gray-500 leading-relaxed">
          {effectiveData?.meta?.data_freshness}. These signals are meant for development support and organizational planning — not performance evaluation or disciplinary decisions. See your platform's Privacy Policy for the full taxonomy of what can and cannot be used at the individual level.
        </p>
      </div>

    </div>
  );
}
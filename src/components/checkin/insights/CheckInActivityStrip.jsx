import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Users, Sun, Moon, Info, Loader2 } from "lucide-react";

const fmtDate = (iso) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";

/**
 * Check-in activity for the organisation. Participation is always shown;
 * measure averages stay behind the minimum group size the rest of the
 * organisation reporting uses, and the reason is stated rather than left blank.
 */
export default function CheckInActivityStrip() {
  const activeClientId = useActiveClientId();

  const { data, isLoading } = useQuery({
    queryKey: ["tenant-check-in-activity", activeClientId],
    queryFn: async () => {
      const res = await base44.functions.invoke(
        "getTenantCheckInActivity",
        activeClientId ? { client_id: activeClientId } : {},
      );
      return res?.data || null;
    },
    enabled: true,
  });

  if (isLoading) {
    return (
      <Card className="border border-gray-100 shadow-sm rounded-2xl">
        <CardContent className="px-4 py-6 flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading check-in activity…
        </CardContent>
      </Card>
    );
  }

  if (!data || data.error) return null;

  const peak = Math.max(1, ...(data.by_day || []).map((d) => d.count));
  const hasActivity = data.total_check_ins > 0;

  return (
    <Card className="border border-gray-100 shadow-sm rounded-2xl">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-sm">Check-in Activity</CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">
                What people actually did — last {data.window_days} days
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[11px] text-gray-500">
            {hasActivity ? `Last check-in ${fmtDate(data.last_activity)}` : "No check-ins yet"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: "Check-ins", value: data.total_check_ins },
            { label: "People checking in", value: data.participants },
            { label: "Morning", value: data.morning_count },
            { label: "Evening", value: data.evening_count },
          ].map((tile) => (
            <div key={tile.label} className="rounded-xl bg-gray-50 px-3 py-2">
              <p className="text-[11px] text-gray-500">{tile.label}</p>
              <p className="text-lg font-bold text-gray-900 leading-tight">{tile.value}</p>
            </div>
          ))}
        </div>

        <div>
          <p className="text-[11px] text-gray-500 mb-1.5">Completed per day (last 14 days)</p>
          <div className="flex items-end gap-1 h-12">
            {(data.by_day || []).map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${fmtDate(d.date)}: ${d.count}`}>
                <div
                  className={`w-full rounded-sm ${d.count > 0 ? "bg-emerald-500" : "bg-gray-200"}`}
                  style={{ height: `${Math.max(4, (d.count / peak) * 100)}%` }}
                />
              </div>
            ))}
          </div>
        </div>

        {data.content_unlocked && data.measures?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.measures.map((m) => (
              <div key={m.key} className="rounded-lg border border-gray-100 px-3 py-1.5">
                <span className="text-[11px] text-gray-500">{m.label}</span>
                <span className="ml-1.5 text-sm font-semibold text-gray-900">{m.average}/5</span>
              </div>
            ))}
          </div>
        )}

        {!data.content_unlocked && hasActivity && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2">
            <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              Answer-level trends appear once {data.minimum_group}+ people are checking in — this
              organisation has {data.participants}. Participation above is always shown.
            </p>
          </div>
        )}

        {!hasActivity && (
          <p className="text-xs text-gray-500">
            No check-ins have been completed in the last {data.window_days} days. Check-ins sent to
            this organisation will appear here as soon as someone completes one.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
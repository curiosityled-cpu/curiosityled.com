import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import AccountDrilldownBody from "./AccountDrilldownBody";
import TeamDrilldownBody from "./TeamDrilldownBody";

/**
 * The one place the Hub opens a level deeper. Both drill-downs read through the
 * same tenant-resolved call, so the sheet never assembles its own picture from
 * whatever the browser happens to hold.
 */
export default function DrilldownSheet({
  open,
  onOpenChange,
  kind = "account",
  id = null,
  fallbackTitle = "",
  onOpenAccount,
  onOpenTeam,
}) {
  const clientId = useActiveClientId();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["account-team-drilldown", clientId, kind, id],
    queryFn: async () => {
      const res = await base44.functions.invoke("getAccountTeamDrilldown", {
        client_id: clientId || undefined,
        kind,
        id,
      });
      return res?.data || null;
    },
    enabled: open && !!clientId && !!id,
    staleTime: 2 * 60 * 1000,
  });

  const title = kind === "account" ? data?.account?.name || fallbackTitle : data?.team?.manager_name || fallbackTitle;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl p-0 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 pt-6 pb-4">
          <SheetHeader>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0202ff]">
              {kind === "account" ? "Customer account" : "Manager's team"}
            </p>
            <SheetTitle className="text-lg font-bold text-gray-900 pr-8">{title || "Drill-down"}</SheetTitle>
            <SheetDescription className="text-xs text-gray-500 leading-relaxed">
              {kind === "account"
                ? "Who is assigned to this account, who leads them, and the workload it demanded."
                : "This manager's people across every account they work on."}
            </SheetDescription>
          </SheetHeader>
        </div>

        <div className="px-6 py-5">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
          ) : isError || !data ? (
            <div className="rounded-2xl border border-red-100 bg-red-50/60 px-4 py-6 text-sm text-red-700">
              This drill-down could not be loaded. Close it and try again from the Hub.
            </div>
          ) : kind === "account" ? (
            <AccountDrilldownBody detail={data} onOpenTeam={onOpenTeam} />
          ) : (
            <TeamDrilldownBody detail={data} onOpenAccount={onOpenAccount} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
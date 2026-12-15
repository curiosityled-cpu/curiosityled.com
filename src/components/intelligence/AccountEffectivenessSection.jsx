import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase, Layers, UserCheck, Info, ChevronRight } from "lucide-react";
import AccountEffectivenessCard from "./AccountEffectivenessCard";
import DrilldownSheet from "./DrilldownSheet";

/**
 * Phase 3 of the Hub: the leadership layer joined to the operational layer that
 * already existed in the app (customer accounts, staff assignments, roster
 * identities, Homebase labour).
 *
 * Everything is read through one tenant-resolved backend call, so the browser
 * never assembles a cross-tenant picture and never sees a name attached to a
 * wellbeing answer.
 */
export default function AccountEffectivenessSection() {
  const clientId = useActiveClientId();

  // One sheet carries both directions of Phase 5: an account opens the managers
  // on it, a manager opens their team, and either leads back to the other.
  const [drill, setDrill] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["account-effectiveness", clientId],
    queryFn: async () => {
      const res = await base44.functions.invoke("getAccountEffectiveness", { client_id: clientId || undefined });
      return res?.data || null;
    },
    enabled: !!clientId,
    staleTime: 5 * 60 * 1000,
  });

  const accounts = data?.accounts || [];
  const managers = data?.managers || [];
  const sources = data?.sources || {};

  const sourcePills = [
    { label: "Accounts", value: sources.accounts ?? 0 },
    { label: "Active assignments", value: sources.active_assignments ?? 0 },
    { label: "Roster identities", value: sources.roster ?? 0 },
    { label: "Check-ins (14d)", value: sources.check_ins_14d ?? 0 },
    { label: "Homebase labour", value: sources.homebase_connected ? "connected" : "not connected" },
  ];

  return (
    <div className="space-y-4">
      <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
        <CardHeader className="pb-3 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0202ff]" />
                Account effectiveness
              </CardTitle>
              <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
                Leadership signals read by the customer account they were worked on, next to the workload that
                account demanded. The two panels are reported side by side and never combined.
              </p>
            </div>
            <Badge variant="outline" className="text-[10px] shrink-0">
              {data?.check_in_window_days ?? 14}d signals · {data?.labor_window_days ?? 28}d labour
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="flex flex-wrap gap-1.5">
            {sourcePills.map((p) => (
              <span
                key={p.label}
                className="inline-flex items-center gap-1.5 text-[10px] text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-2 py-0.5"
              >
                <span className="font-semibold text-gray-900">{p.value}</span>
                {p.label}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid xl:grid-cols-2 gap-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : isError ? (
        <Card className="border border-red-100 bg-red-50/50 rounded-2xl">
          <CardContent className="py-6 px-5 text-sm text-red-700">
            Account effectiveness could not be loaded. Try refreshing the Hub.
          </CardContent>
        </Card>
      ) : !accounts.length ? (
        <Card className="border border-dashed border-gray-200 shadow-sm rounded-2xl">
          <CardContent className="py-12 text-center px-6">
            <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Layers className="w-7 h-7 text-gray-400" />
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-1.5">No customer accounts yet</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Accounts are created in User management, and staff are assigned to them there. Once an account has
              people assigned, its leadership signals appear here — with operational workload alongside it when
              Homebase is connected.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid xl:grid-cols-2 gap-4">
          {accounts.map((account) => (
            <AccountEffectivenessCard
              key={account.account_id}
              account={account}
              onOpen={() => setDrill({ kind: "account", id: account.account_id, title: account.name })}
            />
          ))}
        </div>
      )}

      {managers.length > 0 && (
        <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0202ff]" />
              Manager workload
            </CardTitle>
            <p className="text-xs text-gray-500 mt-1">
              The people each manager holds and the hours they recorded — context for reading that manager's
              signals, not a score of them. Select a manager to open their team.
            </p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="overflow-x-auto">
              <div className="min-w-[620px]">
                <div className="grid grid-cols-[1.6fr_0.6fr_1.3fr_0.9fr_0.9fr_0.3fr] gap-3 px-1 pb-2 border-b border-gray-100">
                  {["Manager", "People", "Accounts", "Checked in (14d)", "Hours / person", ""].map((h, i) => (
                    <p key={`${h}-${i}`} className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </p>
                  ))}
                </div>
                {managers.map((m) => (
                  <button
                    key={m.manager_email}
                    type="button"
                    onClick={() => setDrill({ kind: "team", id: m.manager_email, title: m.manager_email })}
                    className="w-full grid grid-cols-[1.6fr_0.6fr_1.3fr_0.9fr_0.9fr_0.3fr] gap-3 px-1 py-2.5 border-b border-gray-50 last:border-0 items-center text-left rounded-lg transition hover:bg-[#0202ff]/[0.03]"
                  >
                    <p className="text-xs text-gray-800 truncate" title={m.manager_email}>
                      {m.manager_email}
                    </p>
                    <p className="text-xs font-semibold text-gray-900">{m.people}</p>
                    <p className="text-xs text-gray-600 truncate" title={(m.accounts || []).join(", ")}>
                      {(m.accounts || []).length
                        ? m.accounts.join(", ") + (m.account_count > m.accounts.length ? ` +${m.account_count - m.accounts.length}` : "")
                        : "Unassigned"}
                    </p>
                    <p className="text-xs text-gray-600">
                      {m.participating_14d}/{m.people}
                      {m.participation_pct != null ? (
                        <span className="text-gray-400"> · {m.participation_pct}%</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-gray-600">
                      {m.hours_per_person == null ? <span className="text-gray-400">no labour data</span> : `${m.hours_per_person} h`}
                    </p>
                    <ChevronRight className="w-4 h-4 text-gray-300 justify-self-end" />
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-start gap-2 text-[11px] text-gray-500 px-1 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
        <span>
          Operational metrics describe workload only. They are never combined with individual wellbeing answers.
          Opening an account or a team shows participation and workload — never an answer, a score or a note — and
          distributions appear only once {data?.min_group_size ?? 5} people have checked in.
        </span>
      </div>

      <DrilldownSheet
        open={!!drill}
        onOpenChange={(open) => {
          if (!open) setDrill(null);
        }}
        kind={drill?.kind || "account"}
        id={drill?.id || null}
        fallbackTitle={drill?.title || ""}
        onOpenAccount={(accountId, name) => setDrill({ kind: "account", id: accountId, title: name })}
        onOpenTeam={(email, name) => setDrill({ kind: "team", id: email, title: name })}
      />
    </div>
  );
}
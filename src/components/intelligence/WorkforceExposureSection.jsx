import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { useAuth } from "@/components/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase, DollarSign, Info, Pencil, TrendingDown, Users } from "lucide-react";
import ExposureAccountRow from "./ExposureAccountRow";
import CohortStrip from "./CohortStrip";
import SupervisorCapabilityTable from "./SupervisorCapabilityTable";
import ExposureAssumptionsDialog from "./ExposureAssumptionsDialog";
import AccountAssurancePack from "./AccountAssurancePack";
import { money } from "@/lib/exposureFormat";

/**
 * Phase 6 of the Hub: what the leadership signal costs.
 *
 * Participation is a behaviour; a CPO cannot act on a behaviour. This section
 * prices the same observations against the tenant's own seat economics, per
 * account and per supervisor, and states every driver behind the number. The
 * pack it opens is the artifact that goes into a client QBR.
 */
function Tile({ label, value, suffix, icon: Icon, tone = "text-gray-900" }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white px-4 py-3">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      </div>
      <p className={`text-xl font-bold ${tone}`}>
        {value}
        {suffix ? <span className="text-[11px] font-medium text-gray-500 ml-1">{suffix}</span> : null}
      </p>
    </div>
  );
}

export default function WorkforceExposureSection() {
  const clientId = useActiveClientId();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [packAccount, setPackAccount] = useState(null);

  const appRole = user?.data?.app_role || user?.app_role || "";
  const canEdit =
    ["Admin Level 1", "Admin Level 2", "Super Administrator", "Platform Admin"].includes(appRole) ||
    user?.role === "admin";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["workforce-exposure", clientId],
    queryFn: async () => {
      const res = await base44.functions.invoke("getWorkforceExposure", { client_id: clientId || undefined });
      return res?.data || null;
    },
    enabled: !!clientId,
    staleTime: 5 * 60 * 1000,
  });

  const assumptions = data?.assumptions || null;
  const org = data?.org || {};
  const accounts = data?.accounts || [];
  const currency = assumptions?.currency || "USD";

  return (
    <div className="space-y-4">
      <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
        <CardHeader className="pb-3 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-[#0202ff]" />
                Attrition exposure
              </CardTitle>
              <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
                Participation, new-hire concentration, load and manager span, priced against your own seat
                economics. Every figure names its drivers, and an account with no data is never treated as risk-free.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge
                variant="outline"
                className={`text-[10px] ${assumptions?.configured ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}
              >
                {assumptions?.configured
                  ? `${money(assumptions.replacement_cost, currency)} / seat · ${assumptions.baseline_annual_attrition_pct}% baseline`
                  : "Using default assumptions"}
              </Badge>
              {canEdit ? (
                <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setEditOpen(true)}>
                  <Pencil className="w-3 h-3 mr-1" />
                  Edit
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5">
          {isLoading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-100 bg-red-50/60 px-4 py-4 text-sm text-red-700">
              Exposure could not be modelled. Try refreshing the Hub.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <Tile label="People assigned" value={org.headcount ?? 0} icon={Users} />
              <Tile
                label="Projected attrition"
                value={org.projected_attrition_pct == null ? "—" : `${org.projected_attrition_pct}%`}
                suffix={org.risk_index != null ? `risk ${org.risk_index}/100` : undefined}
                icon={TrendingDown}
                tone={org.band === "high" ? "text-red-600" : org.band === "elevated" ? "text-amber-600" : "text-gray-900"}
              />
              <Tile label="Expected leavers (12m)" value={org.expected_leavers ?? "—"} suffix="seats" icon={Users} />
              <Tile label="Cost at risk (12m)" value={money(org.cost_at_risk, currency)} icon={DollarSign} />
            </div>
          )}

          {assumptions ? (
            <p className="text-[11px] text-gray-500 mt-3 leading-relaxed">
              Modelled on {money(assumptions.replacement_cost, currency)} per replacement, a{" "}
              {assumptions.baseline_annual_attrition_pct}% baseline annual attrition rate and a{" "}
              {assumptions.ramp_months}-month ramp. {assumptions.configured ? "" : "These are defaults — replace them with your own numbers before quoting a figure."}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {!isLoading && !isError && !accounts.length ? (
        <Card className="border border-dashed border-gray-200 shadow-sm rounded-2xl">
          <CardContent className="py-10 text-center px-6">
            <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-7 h-7 text-gray-400" />
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-1.5">No customer accounts to price yet</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Exposure is read per customer account. Once accounts exist and staff are assigned to them in User
              management, each account's risk and cost appear here.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {accounts.length ? (
        <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
          <CardContent className="px-5 py-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-sm font-bold text-gray-900">Exposure by account</p>
                <p className="text-[11px] text-gray-500">
                  Attrition is an account-level number. A blended company average can look fine while one account
                  has quietly turned over twice. Select an account for its assurance pack.
                </p>
              </div>
              <span className="text-[10px] text-gray-400 shrink-0">
                {money(data?.totals?.cost_at_risk, currency)} across {data?.totals?.accounts ?? 0} accounts
              </span>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[860px]">
                <div className="grid grid-cols-[1.5fr_0.5fr_1.1fr_0.8fr_0.9fr_1fr_0.25fr] gap-3 px-1 pb-2 border-b border-gray-100">
                  {["Account", "People", "Participation (14d)", "New hires", "Risk", "Cost at risk", ""].map((h) => (
                    <p key={h} className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </p>
                  ))}
                </div>
                {accounts.map((account) => (
                  <ExposureAccountRow key={account.account_id} account={account} onOpen={setPackAccount} />
                ))}
              </div>
            </div>

            {data?.totals?.contracts_measured ? (
              <p className="text-[11px] text-gray-500 mt-3">
                {data.totals.contracts_breached} account{data.totals.contracts_breached === 1 ? "" : "s"} above their
                contractual attrition ceiling, {data.totals.contracts_approaching} approaching it — of{" "}
                {data.totals.contracts_measured} with a leaver count recorded.
              </p>
            ) : (
              <p className="text-[11px] text-gray-500 mt-3">
                No account has a leaver count recorded, so contractual ceilings are not being compared yet. Add
                leavers and the ceiling on an account to see that comparison.
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      <CohortStrip cohorts={data?.cohorts} />
      <SupervisorCapabilityTable supervisors={data?.supervisors} currency={currency} />

      <div className="flex items-start gap-2 text-[11px] text-gray-500 px-1 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
        <span>
          Exposure is a modelled risk, not a prediction about any person. It reads participation, tenure and group
          load — never an answer, a score or a note — and load shares appear only once{" "}
          {data?.min_group_size ?? 5} people have checked in.
        </span>
      </div>

      <ExposureAssumptionsDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        assumptions={assumptions}
        clientId={clientId}
      />

      <AccountAssurancePack
        open={!!packAccount}
        onOpenChange={(open) => {
          if (!open) setPackAccount(null);
        }}
        account={packAccount}
        assumptions={assumptions}
      />
    </div>
  );
}
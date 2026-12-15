import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserCheck } from "lucide-react";
import { BAND_STYLE, deltaLabel, money } from "@/lib/exposureFormat";

/**
 * The supervisor is the mechanism behind attrition, so the supervisor is the
 * row: their span, their team's participation, their team's load and their
 * team's exposure. It reads the team, never the person.
 */
export default function SupervisorCapabilityTable({ supervisors, currency = "USD" }) {
  const rows = supervisors || [];
  if (!rows.length) return null;

  return (
    <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
      <CardContent className="px-5 py-4">
        <div className="flex items-center gap-2 mb-1">
          <UserCheck className="w-4 h-4 text-[#0202ff]" />
          <p className="text-sm font-bold text-gray-900">Supervisor capability</p>
        </div>
        <p className="text-[11px] text-gray-500 mb-3 max-w-2xl leading-relaxed">
          Every frontline manager was promoted for agent performance, not for leading. Span, participation and
          exposure are read per team — this is where the risk actually sits.
        </p>

        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-[1.5fr_0.5fr_1.2fr_0.9fr_0.8fr_0.8fr_1fr] gap-3 px-1 pb-2 border-b border-gray-100">
              {["Manager", "Span", "Accounts", "Participation", "High load", "Interventions", "Cost at risk"].map((h) => (
                <p key={h} className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {h}
                </p>
              ))}
            </div>
            {rows.map((m) => {
              const band = BAND_STYLE[m.band] || BAND_STYLE.unknown;
              return (
                <div
                  key={m.manager_email}
                  className="grid grid-cols-[1.5fr_0.5fr_1.2fr_0.9fr_0.8fr_0.8fr_1fr] gap-3 px-1 py-2.5 border-b border-gray-50 last:border-0 items-center"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate" title={m.manager_email}>
                      {m.manager_name}
                    </p>
                    <Badge variant="outline" className={`text-[9px] mt-0.5 ${band.cls}`}>
                      {band.label}
                      {m.risk_index != null ? ` · ${m.risk_index}` : ""}
                    </Badge>
                  </div>
                  <p className="text-xs font-semibold text-gray-900">{m.span}</p>
                  <p className="text-xs text-gray-600 truncate" title={(m.accounts || []).join(", ")}>
                    {(m.accounts || []).length
                      ? m.accounts.join(", ") +
                        (m.account_count > m.accounts.length ? ` +${m.account_count - m.accounts.length}` : "")
                      : "Unassigned"}
                  </p>
                  <div>
                    <p className="text-xs text-gray-700">
                      {m.participation_pct == null ? "—" : `${m.participation_pct}%`}
                      <span className="text-gray-400"> · {m.participating_14d}/{m.span}</span>
                    </p>
                    <p className="text-[10px] text-gray-400">{deltaLabel(m.participation_delta)}</p>
                  </div>
                  <p className="text-xs text-gray-600">
                    {m.high_load_pct == null ? <span className="text-gray-400">gated</span> : `${m.high_load_pct}%`}
                  </p>
                  <p className="text-xs text-gray-600">{m.active_interventions}</p>
                  <p className="text-xs font-semibold text-gray-900">{money(m.cost_at_risk, currency)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Clock, ShieldAlert, ArrowUpRight, ChevronRight } from "lucide-react";

/**
 * One customer account, read two ways that are deliberately kept apart:
 *
 *   leadership   what the people on this account reported (aggregated, never named)
 *   operational  what the account demanded of them (recorded labour)
 *
 * The panels sit side by side but never merge into a single score. Workload is
 * context for reading a signal, not a correction to it.
 */

const STATUS_LABEL = {
  active: "Active",
  on_hold: "On hold",
  ended: "Ended",
};

const STATUS_CLASS = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  on_hold: "bg-amber-50 text-amber-700 border-amber-200",
  ended: "bg-gray-100 text-gray-600 border-gray-200",
};

function Figure({ label, value, suffix, muted }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-0.5 ${muted ? "text-sm text-gray-500 italic" : "text-lg font-bold text-gray-900"}`}>
        {value}
        {!muted && suffix ? <span className="text-xs font-medium text-gray-500 ml-1">{suffix}</span> : null}
      </p>
    </div>
  );
}

export default function AccountEffectivenessCard({ account, onOpen }) {
  const lead = account.leadership || {};
  const ops = account.operational || {};
  const noStaff = (lead.people_assigned || 0) === 0;

  return (
    <Card
      className="group border border-gray-100 shadow-sm rounded-2xl bg-white overflow-hidden cursor-pointer transition hover:border-[#0202ff]/25 hover:shadow-md"
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen?.();
        }
      }}
    >
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-gray-900 truncate">{account.name}</h3>
              <Badge variant="outline" className={`text-[10px] ${STATUS_CLASS[account.status] || STATUS_CLASS.active}`}>
                {STATUS_LABEL[account.status] || account.status}
              </Badge>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {account.industry ? `${account.industry} · ` : ""}
              {lead.people_assigned} {lead.people_assigned === 1 ? "person assigned" : "people assigned"}
              {lead.roster_only ? ` · ${lead.roster_only} roster-only` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-semibold text-gray-400 group-hover:text-[#0202ff] transition">
              Open
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#0202ff]/5 border border-[#0202ff]/15 flex items-center justify-center">
              <ChevronRight className="w-4 h-4 text-[#0202ff]" />
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 border-t border-gray-100">
          {/* Leadership — self-reported, aggregated */}
          <div className="px-5 py-4 bg-indigo-50/40">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-3.5 h-3.5 text-indigo-600" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Leadership signals</p>
            </div>

            {noStaff ? (
              <p className="text-xs text-gray-500 italic leading-relaxed">
                Nobody is assigned to this account yet, so there is nothing to read here.
              </p>
            ) : (
              <div className="space-y-3">
                <Figure
                  label={`Check-in participation (${lead.participating_14d}/${lead.people_assigned}, 14d)`}
                  value={lead.participation_pct == null ? "—" : `${lead.participation_pct}%`}
                  suffix={lead.check_ins_14d ? `${lead.check_ins_14d} check-ins` : undefined}
                />
                {lead.distribution_allowed ? (
                  <div className="grid grid-cols-2 gap-3">
                    <Figure
                      label="Stretched share"
                      value={lead.stretched_pct == null ? "—" : `${lead.stretched_pct}%`}
                    />
                    <Figure
                      label="High-load share"
                      value={lead.high_load_pct == null ? "—" : `${lead.high_load_pct}%`}
                    />
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-[11px] text-gray-600 leading-relaxed">
                    <ShieldAlert className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                    <span>{lead.reason}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Operational — workload, never wellbeing */}
          <div className="px-5 py-4 bg-slate-50 md:border-l border-gray-100 border-t md:border-t-0">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-3.5 h-3.5 text-slate-600" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">Operational load</p>
              <span className="text-[9px] font-medium uppercase tracking-wide text-slate-500 border border-slate-200 rounded px-1.5 py-0.5">
                not wellbeing
              </span>
            </div>

            {ops.labor_connected ? (
              <div className="space-y-3">
                <Figure label="Recorded labour (28d)" value={ops.labor_hours_28d ?? "—"} suffix="hours" />
                <div className="grid grid-cols-2 gap-3">
                  <Figure label="Hours per person" value={ops.hours_per_person ?? "—"} suffix="h" />
                  <Figure label="People with hours" value={ops.people_with_hours ?? "—"} />
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500 leading-relaxed">
                No labour data connected.{" "}
                <Link
                  to="/integrations/homebase"
                  onClick={(e) => e.stopPropagation()}
                  className="text-[#0202ff] font-medium hover:underline inline-flex items-center gap-0.5"
                >
                  Connect Homebase <ArrowUpRight className="w-3 h-3" />
                </Link>{" "}
                to read this account's workload alongside its leadership signals.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldAlert, UserPlus } from "lucide-react";

/**
 * New hires against tenured people. The first 90 days is where BPO attrition is
 * decided, so the two populations are read side by side rather than blended into
 * one organisation average that hides both.
 */
function CohortCard({ title, icon: Icon, cohort, accent }) {
  const gated = cohort?.distribution_allowed === false;
  return (
    <div className={`rounded-xl border border-gray-100 bg-white px-4 py-3 ${accent}`}>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon className="w-3.5 h-3.5 text-gray-500" />
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-600">{title}</p>
        <span className="text-[10px] text-gray-400 ml-auto">{cohort?.headcount ?? 0} people</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-[10px] text-gray-500">Participation (14d)</p>
          <p className="text-lg font-bold text-gray-900">
            {cohort?.participation_pct == null ? "—" : `${cohort.participation_pct}%`}
            <span className="text-[10px] font-medium text-gray-400 ml-1">
              {cohort?.participating_14d ?? 0}/{cohort?.headcount ?? 0}
            </span>
          </p>
        </div>
        <div>
          <p className="text-[10px] text-gray-500">High load</p>
          {gated ? (
            <p className="text-[10px] text-gray-500 leading-snug mt-1 flex items-start gap-1">
              <ShieldAlert className="w-3 h-3 text-gray-400 mt-0.5 shrink-0" />
              <span>{cohort?.reason}</span>
            </p>
          ) : (
            <p className="text-lg font-bold text-gray-900">
              {cohort?.high_load_pct == null ? "—" : `${cohort.high_load_pct}%`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CohortStrip({ cohorts }) {
  if (!cohorts) return null;
  return (
    <Card className="border border-gray-100 shadow-sm rounded-2xl bg-white">
      <CardContent className="px-5 py-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-sm font-bold text-gray-900">New hires vs tenured</p>
            <p className="text-[11px] text-gray-500">
              The same two readings, split by tenure. A gap here is an onboarding problem, not a pay problem.
            </p>
          </div>
          <span className="text-[10px] text-gray-400 shrink-0">
            {cohorts.tenure_known ?? 0} with a start date
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <CohortCard title="First 90 days" icon={UserPlus} cohort={cohorts.new_hire} accent="bg-amber-50/40" />
          <CohortCard title="Tenured (90d+)" icon={ShieldAlert} cohort={cohorts.tenured} accent="bg-slate-50/60" />
        </div>
      </CardContent>
    </Card>
  );
}
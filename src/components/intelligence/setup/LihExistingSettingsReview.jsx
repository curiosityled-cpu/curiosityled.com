import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Database, Building2, Users } from "lucide-react";

function Value({ label, value, suffix }) {
  return (
    <div>
      <p className="text-[11px] text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-gray-900 mt-0.5">
        {value == null || value === "" ? <span className="text-gray-400 font-normal">Not recorded</span> : `${value}${suffix || ""}`}
      </p>
    </div>
  );
}

/**
 * LihExistingSettingsReview — what the Hub already reads from records that
 * exist elsewhere. Shown so an administrator can see that workforce economics
 * and account terms are configured in one place, and are not re-entered here.
 */
export default function LihExistingSettingsReview({ review, onOpenHub }) {
  const workforce = review?.workforce || null;
  const accounts = review?.accounts || { total: 0, with_attrition_ceiling: 0, with_leavers_recorded: 0 };
  const organisation = review?.organisation || {};

  return (
    <Card className="border border-gray-200 shadow-sm rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Database className="w-4 h-4 text-gray-500" />
          Settings this Hub already uses
        </CardTitle>
        <p className="text-xs text-gray-500 leading-relaxed">
          Reviewed before adding anything new. These live in the records that own them, so there is one place to
          change each figure.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-xs font-semibold text-gray-700">Organisation</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pl-5">
            <Value label="Industry" value={organisation.industry} />
            <Value label="Business timezone" value={organisation.business_timezone} />
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-xs font-semibold text-gray-700">Workforce economics</p>
            <Badge variant="outline" className="text-[10px]">
              {workforce ? "Configured" : "Not configured"}
            </Badge>
          </div>
          {workforce ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pl-5">
              <Value label="Replacement cost" value={workforce.replacement_cost} suffix={` ${workforce.currency}`} />
              <Value label="Baseline annual attrition" value={workforce.baseline_annual_attrition_pct} suffix="%" />
              <Value label="Contract attrition ceiling" value={workforce.contract_attrition_threshold_pct} suffix="%" />
            </div>
          ) : (
            <p className="text-xs text-gray-500 pl-5 leading-relaxed">
              No workforce assumptions recorded for this organisation yet, so cost-at-risk figures are not shown.
            </p>
          )}
          {onOpenHub && (
            <button
              onClick={onOpenHub}
              className="ml-5 text-xs text-[#0202ff] hover:underline inline-flex items-center gap-1"
            >
              Change in the Hub's Account lens <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="space-y-2 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-xs font-semibold text-gray-700">Customer accounts</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pl-5">
            <Value label="Accounts" value={accounts.total} />
            <Value label="With a contractual ceiling" value={accounts.with_attrition_ceiling} />
            <Value label="With leavers recorded" value={accounts.with_leavers_recorded} />
          </div>
          <p className="text-[11px] text-gray-500 pl-5 leading-relaxed">
            Account headcount, contract attrition ceilings and leaver counts are recorded on each customer
            account, not here.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
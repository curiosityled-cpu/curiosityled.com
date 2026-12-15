import React from "react";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";
import { BAND_STYLE, CONTRACT_STYLE, deltaLabel, money } from "@/lib/exposureFormat";

/**
 * One account's exposure, as a row. The risk band is the reading; the dollar
 * figure is what it costs; the contract badge is what the client signed. All
 * three come from the same server call, so they can never disagree.
 */
export default function ExposureAccountRow({ account, onOpen }) {
  const band = BAND_STYLE[account.band] || BAND_STYLE.unknown;
  const contract = CONTRACT_STYLE[account.contract?.status] || CONTRACT_STYLE.unknown;
  const declining = account.participation_delta != null && account.participation_delta < 0;

  return (
    <button
      type="button"
      onClick={() => onOpen?.(account)}
      className="w-full grid grid-cols-[1.5fr_0.5fr_1.1fr_0.8fr_0.9fr_1fr_0.25fr] gap-3 px-1 py-2.5 border-b border-gray-50 last:border-0 items-center text-left rounded-lg transition hover:bg-[#0202ff]/[0.03]"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-900 truncate">{account.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className={`text-[9px] border rounded px-1 py-0.5 ${contract.cls}`}>{contract.label}</span>
          {account.contract?.actual_attrition_pct != null ? (
            <span className="text-[10px] text-gray-400">{account.contract.actual_attrition_pct}% actual</span>
          ) : null}
        </div>
      </div>

      <p className="text-xs font-semibold text-gray-900">{account.headcount}</p>

      <div>
        <p className="text-xs text-gray-700">
          {account.participation_pct == null ? "—" : `${account.participation_pct}%`}
          <span className="text-gray-400"> · {account.participating_14d}/{account.headcount}</span>
        </p>
        <p className={`text-[10px] ${declining ? "text-red-600" : "text-gray-400"}`}>
          {deltaLabel(account.participation_delta)}
        </p>
      </div>

      <p className="text-xs text-gray-600">
        {account.new_hire_share_pct == null ? (
          <span className="text-gray-400">no start dates</span>
        ) : (
          `${account.new_hire_share_pct}%`
        )}
      </p>

      <div>
        <Badge variant="outline" className={`text-[10px] ${band.cls}`}>
          {band.label}
          {account.risk_index != null ? ` · ${account.risk_index}` : ""}
        </Badge>
        {account.projected_attrition_pct != null ? (
          <p className="text-[10px] text-gray-400 mt-0.5">{account.projected_attrition_pct}% projected</p>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-900">{money(account.cost_at_risk, account.currency)}</p>
        {account.expected_leavers != null ? (
          <p className="text-[10px] text-gray-400">{account.expected_leavers} seats / 12m</p>
        ) : null}
      </div>

      <ChevronRight className="w-4 h-4 text-gray-300 justify-self-end" />
    </button>
  );
}
import React from "react";
import { Shield, Users, RefreshCw, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * ParticipationOnlyPanel — the honest read for a group that is too small for
 * distribution.
 *
 * Previously an organisation below the threshold saw a single refusal card and
 * nothing else, so a three-person BPO team had no wellbeing read at all. The
 * participation counts identify nobody, so they are always shown; every signal
 * that would identify someone is listed with the reason it is withheld.
 */
export default function ParticipationOnlyPanel({ data, onRefresh }) {
  const participation = data?.participation || {};
  const suppressed = data?.suppressed_blocks || [];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3">
        <Shield className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-amber-800">
            Participation only — signal detail needs more people
          </p>
          <p className="text-xs text-amber-700 mt-1 leading-relaxed">{data?.reason}</p>
        </div>
        {onRefresh && (
          <Button
            size="sm"
            variant="ghost"
            className="flex-shrink-0 text-xs text-amber-700 hover:bg-amber-100 h-7"
            onClick={onRefresh}
          >
            <RefreshCw className="w-3 h-3 mr-1" /> Refresh
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="shadow-sm border border-gray-100 bg-white rounded-2xl">
          <CardContent className="px-4 py-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#0202ff]">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-500 mb-0.5">People checking in (14d)</p>
                <p className="text-2xl font-bold text-gray-900 leading-none">
                  {participation.people_checking_in ?? participation.managers_with_trend_data ?? 0}
                </p>
                <p className="text-[10px] text-gray-400 mt-2 leading-relaxed border-t border-gray-50 pt-1.5">
                  {participation.source === "check_ins"
                    ? "Distinct people who completed a check-in in the last 14 days"
                    : participation.note}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border border-gray-100 bg-white rounded-2xl">
          <CardContent className="px-4 py-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-emerald-500">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-500 mb-0.5">Checking in regularly</p>
                <p className="text-2xl font-bold text-gray-900 leading-none">
                  {participation.active_engagers ?? 0}
                </p>
                <p className="text-[10px] text-gray-400 mt-2 leading-relaxed border-t border-gray-50 pt-1.5">
                  People with three or more check-ins in the last 14 days
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm border border-gray-100 bg-white rounded-2xl">
        <CardContent className="px-5 py-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center">
              <Info className="w-3 h-3 text-gray-400" />
            </div>
            <p className="text-sm font-semibold text-gray-900">Withheld until the group is larger</p>
            <span className="ml-auto text-[10px] text-gray-400">
              {data?.total_managers ?? 0} of {data?.minimum_required ?? 5} with trend data
            </span>
          </div>
          <ul className="space-y-1.5">
            {suppressed.map((item) => (
              <li key={item.block} className="flex items-start gap-2">
                <span className="text-[11px] font-medium text-gray-600 capitalize w-36 flex-shrink-0">
                  {item.block.replace(/_/g, " ")}
                </span>
                <span className="text-[11px] text-gray-400 leading-relaxed">{item.reason}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-gray-400 leading-relaxed mt-3 pt-3 border-t border-gray-50">
            Named drill-down is never available, at any group size. Individual check-in content stays
            private to the person who wrote it.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
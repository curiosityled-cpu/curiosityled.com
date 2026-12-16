/**
 * MemberDetailPanel — the expanded read of one person.
 *
 * One panel, used by both the flat roster row and the reporting chart, so a
 * person reads identically whichever way the manager reached them. Frontline
 * roster-only staff carry no goals, assessments or journeys: their panel shows
 * who they are and how their check-ins reach us instead of a wall of zeroes.
 */
import React from "react";
import { Target, BookOpen, BarChart3, Calendar, Gauge, Send } from "lucide-react";
import OwnedKpiList from "@/components/team/OwnedKpiList";

function Tile({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={`w-3.5 h-3.5 ${color}`} />
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">{label}</p>
      </div>
      <p className="text-xs font-semibold text-gray-900">{value}</p>
      <p className="text-[10px] text-gray-500">{sub}</p>
    </div>
  );
}

export default function MemberDetailPanel({ member }) {
  const m = member;

  if (m.is_frontline) {
    return (
      <div className="bg-muted/30 rounded-xl px-3 py-2.5">
        <div className="flex items-center gap-1.5 mb-1">
          <Send className="w-3.5 h-3.5 text-[#0202ff]" />
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Check-in channel
          </p>
        </div>
        <p className="text-xs font-semibold text-card-foreground">
          {m.teams_connected ? "Teams" : "Web link"}
        </p>
        <p className="text-[10px] text-muted-foreground">
          {m.last_check_in_at
            ? `Last check-in ${new Date(m.last_check_in_at).toLocaleDateString()}`
            : "No check-in yet"}
          {" · roster-only, no platform account"}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Tile
          icon={Target}
          label="Goals"
          value={`${m.goals?.completed || 0} done · ${m.goals?.in_progress || 0} active`}
          sub={`${m.goals?.avg_progress || 0}% avg progress`}
          color="text-[#0202ff]"
        />
        <Tile
          icon={BarChart3}
          label="Assessment"
          value={m.assessments?.latest_overall_pct != null ? `${m.assessments.latest_overall_pct}%` : "None"}
          sub={`${m.assessments?.count || 0} on file`}
          color="text-emerald-600"
        />
        <Tile
          icon={BookOpen}
          label="Journeys"
          value={`${m.journeys?.in_progress || 0} active`}
          sub={`${m.journeys?.completed || 0} completed`}
          color="text-amber-600"
        />
        <Tile
          icon={Calendar}
          label="Check-ins"
          value={`${m.checkins?.submitted_count || 0} submitted`}
          sub={`${m.learner_progress?.completed || 0} resources done`}
          color="text-purple-600"
        />
      </div>
      {m.kpis?.length > 0 && (
        <div className="mt-3 bg-white border border-gray-100 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Gauge className="w-3.5 h-3.5 text-[#0202ff]" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Owned KPIs</p>
          </div>
          <OwnedKpiList kpis={m.kpis} />
        </div>
      )}
    </div>
  );
}
import React, { useState } from "react";
import { ChevronDown, ChevronUp, Target, BarChart3, AlertCircle } from "lucide-react";
import MemberDetailPanel from "@/components/team/MemberDetailPanel";

function StatPill({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className={`w-3.5 h-3.5 ${color}`} />
      <span className="text-[10px] text-gray-500">{label}</span>
      <span className="text-xs font-semibold text-gray-800">{value}</span>
    </div>
  );
}

function initials(name) {
  if (!name) return "?";
  return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

export default function TeamMemberRow({ member, isAtRisk }) {
  const [open, setOpen] = useState(false);
  const m = member;
  const name = m.full_name || m.email;

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors text-left"
      >
        <div className="w-9 h-9 rounded-full bg-[#0202ff]/10 text-[#0202ff] flex items-center justify-center text-xs font-semibold flex-shrink-0">
          {initials(name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
            {isAtRisk && <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
          </div>
          <p className="text-[10px] text-gray-500 truncate">{m.current_role || m.app_role || m.email}</p>
        </div>
        <div className="hidden sm:flex items-center gap-4">
          <StatPill icon={Target} label="Goals" value={`${m.goals.completed}/${m.goals.total}`} color="text-[#0202ff]" />
          <StatPill icon={BarChart3} label="Score" value={m.assessments.latest_overall_pct != null ? `${m.assessments.latest_overall_pct}%` : "—"} color="text-emerald-600" />
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 bg-muted/30">
          <div className="mt-2">
            <MemberDetailPanel member={m} />
          </div>
        </div>
      )}
    </div>
  );
}
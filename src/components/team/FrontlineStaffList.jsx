import React from "react";

/**
 * FrontlineStaffList — the non-user staff (roster-only ICs) aligned to this
 * manager's team. They check in via Teams or a web link and are never invited
 * to the platform, so they carry no goals, assessments or journeys: the row
 * shows who they are and whether their check-ins are reaching us.
 */
export default function FrontlineStaffList({ members }) {
  if (!members?.length) return null;

  return (
    <div className="border-t border-border/70">
      <p className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Frontline staff · {members.length}
      </p>
      <div className="divide-y divide-border/70">
        {members.map((ic) => {
          const name = ic.name || ic.email;
          const initials = (name || "?")
            .split(" ")
            .map((p) => p[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();

          return (
            <div key={ic.id || ic.email} className="flex items-center gap-3 px-3 py-2.5">
              <div className="w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-card-foreground truncate">{name}</p>
                <p className="text-[10px] text-muted-foreground truncate">
                  {ic.job_title || ic.team || ic.email}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {ic.teams_connected ? (
                  <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                    Teams
                  </span>
                ) : (
                  <span className="text-[10px] font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                    Web link
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground hidden sm:inline">
                  {ic.last_check_in_at
                    ? new Date(ic.last_check_in_at).toLocaleDateString()
                    : "No check-in"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
import React from "react";
import { Briefcase, ChevronRight, Users } from "lucide-react";
import { ParticipationTimeline, PeopleTable, SignalPanels } from "./drilldownShared";

/**
 * One manager's team, opened. This is the team-level read the account view
 * cannot give: the people they hold across every account they touch, and the
 * accounts those people are actually assigned to.
 */
export default function TeamDrilldownBody({ detail, onOpenAccount }) {
  const team = detail?.team || {};
  const accounts = team.accounts || [];
  const people = detail?.people || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
        {team.manager_role ? (
          <>
            <span className="text-gray-700">{team.manager_role}</span>
            <span className="text-gray-300">·</span>
          </>
        ) : null}
        <span>
          {people.length} {people.length === 1 ? "person" : "people"} · {team.app_users ?? 0} app users ·{" "}
          {team.roster_people ?? 0} roster-only
        </span>
        {accounts.length ? (
          <>
            <span className="text-gray-300">·</span>
            <span>
              {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
            </span>
          </>
        ) : null}
      </div>

      <SignalPanels leadership={team.leadership} operational={team.operational} />

      <div>
        <p className="text-xs font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
          <Briefcase className="w-3.5 h-3.5 text-[#0202ff]" />
          Accounts this team works on
        </p>
        {accounts.length ? (
          <div className="space-y-1.5">
            {accounts.map((a) => (
              <button
                key={a.account_id}
                type="button"
                onClick={() => onOpenAccount?.(a.account_id, a.name)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-3 py-2 text-left transition hover:border-[#0202ff]/25 hover:bg-[#0202ff]/[0.02]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-900 truncate">{a.name}</p>
                  <p className="text-[10px] text-gray-500">
                    {a.people} {a.people === 1 ? "person" : "people"} from this team
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {a.hours_28d != null ? <span className="text-[10px] text-gray-500">{a.hours_28d} h (28d)</span> : null}
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500 italic">
            Nobody on this team is assigned to a customer account, so there is no account read to open.
          </p>
        )}
      </div>

      <ParticipationTimeline days={detail?.timeline} windowDays={detail?.check_in_window_days} />

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1.5 flex items-center gap-1.5">
          <Users className="w-3 h-3 text-gray-400" />
          People on this team
        </p>
        <PeopleTable people={people} emptyLabel="No people report to this manager yet." />
      </div>

      <p className="text-[11px] text-gray-500 leading-relaxed">
        Participation and workload only. No answers, scores or notes are shown here, and shares appear once{" "}
        {detail?.min_group_size ?? 5} people have checked in.
      </p>
    </div>
  );
}
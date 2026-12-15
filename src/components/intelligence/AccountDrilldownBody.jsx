import React from "react";
import { ChevronRight, Users } from "lucide-react";
import { ParticipationTimeline, PeopleTable, SignalPanels } from "./drilldownShared";

/**
 * One customer account, opened. The account card answers "how is this account
 * doing"; this answers "who is on it, who leads them, and what work did it
 * demand" — and hands each manager over to their own team.
 */
export default function AccountDrilldownBody({ detail, onOpenTeam }) {
  const account = detail?.account || {};
  const managers = detail?.managers || [];
  const roles = detail?.roles || [];
  const people = detail?.people || [];
  const meta = [
    account.industry,
    account.account_type ? String(account.account_type).replace(/_/g, " ") : null,
    String(account.status || "active").replace(/_/g, " "),
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
        {meta.map((m, i) => (
          <React.Fragment key={m}>
            {i > 0 ? <span className="text-gray-300">·</span> : null}
            <span className="capitalize">{m}</span>
          </React.Fragment>
        ))}
        <span className="text-gray-300">·</span>
        <span>
          {people.length} {people.length === 1 ? "person" : "people"} assigned · {account.registered ?? 0} app users ·{" "}
          {account.roster_only ?? 0} roster-only
        </span>
      </div>

      {(account.contact_name || account.contact_email || account.contract_start_date) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
          {account.contact_name || account.contact_email ? (
            <span>
              Contact: <span className="text-gray-700">{account.contact_name || account.contact_email}</span>
              {account.contact_name && account.contact_email ? ` · ${account.contact_email}` : ""}
            </span>
          ) : null}
          {account.contract_start_date ? (
            <span>
              Engagement: <span className="text-gray-700">{account.contract_start_date}</span>
              {account.contract_end_date ? ` → ${account.contract_end_date}` : " → open"}
            </span>
          ) : null}
        </div>
      )}

      <SignalPanels leadership={account.leadership} operational={account.operational} />

      <div>
        <p className="text-xs font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[#0202ff]" />
          Managers on this account
        </p>
        {managers.length ? (
          <div className="space-y-1.5">
            {managers.map((m) => (
              <button
                key={m.manager_email}
                type="button"
                onClick={() => onOpenTeam?.(m.manager_email, m.manager_name)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-3 py-2 text-left transition hover:border-[#0202ff]/25 hover:bg-[#0202ff]/[0.02]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-900 truncate">{m.manager_name}</p>
                  <p className="text-[10px] text-gray-500 truncate">
                    {m.people} {m.people === 1 ? "person" : "people"} here · {m.participating_14d} checked in (14d)
                    {m.participation_pct != null ? ` · ${m.participation_pct}%` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {m.hours_per_person != null ? (
                    <span className="text-[10px] text-gray-500">{m.hours_per_person} h/person</span>
                  ) : null}
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500 italic">
            No manager is recorded for the people on this account, so there is no team to open from here.
          </p>
        )}
      </div>

      {roles.length ? (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1.5">Roles held here</p>
          <div className="flex flex-wrap gap-1.5">
            {roles.map((r) => (
              <span
                key={r.role}
                className="inline-flex items-center gap-1.5 text-[10px] text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-2 py-0.5"
              >
                <span className="font-semibold text-gray-900">{r.people}</span>
                {r.role}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <ParticipationTimeline days={detail?.timeline} windowDays={detail?.check_in_window_days} />

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1.5">People assigned</p>
        <PeopleTable people={people} emptyLabel="Nobody is assigned to this account yet." />
      </div>

      <p className="text-[11px] text-gray-500 leading-relaxed">
        Participation and workload only. No answers, scores or notes are shown here, and shares appear once{" "}
        {detail?.min_group_size ?? 5} people have checked in.
      </p>
    </div>
  );
}
import React from "react";
import { ShieldAlert } from "lucide-react";

/**
 * The pieces both drill-downs share. They are the same two readings the account
 * cards use — leadership signals and operational load — so a drill-down is
 * recognised as the same language one level deeper, not a different report.
 */

export function Figure({ label, value, suffix, muted }) {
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

export function SignalPanels({ leadership, operational }) {
  const lead = leadership || {};
  const ops = operational || {};

  return (
    <div className="grid md:grid-cols-2 rounded-2xl border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 bg-indigo-50/40">
        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-2">Leadership signals</p>
        <div className="space-y-2">
          <Figure
            label={`Check-in participation (${lead.participating_14d ?? 0}/${lead.people ?? 0}, 14d)`}
            value={lead.participation_pct == null ? "—" : `${lead.participation_pct}%`}
            suffix={lead.check_ins_14d ? `${lead.check_ins_14d} check-ins` : undefined}
          />
          {lead.distribution_allowed ? (
            <div className="grid grid-cols-2 gap-2">
              <Figure label="Stretched share" value={lead.stretched_pct == null ? "—" : `${lead.stretched_pct}%`} />
              <Figure label="High-load share" value={lead.high_load_pct == null ? "—" : `${lead.high_load_pct}%`} />
            </div>
          ) : (
            <div className="flex items-start gap-1.5 text-[11px] text-gray-600 leading-relaxed">
              <ShieldAlert className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
              <span>{lead.reason}</span>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-3 bg-slate-50 md:border-l border-gray-100 border-t md:border-t-0">
        <div className="flex items-center gap-1.5 mb-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">Operational load</p>
          <span className="text-[9px] font-medium uppercase tracking-wide text-slate-500 border border-slate-200 rounded px-1 py-0.5">
            not wellbeing
          </span>
        </div>
        {ops.labor_connected ? (
          <div className="space-y-2">
            <Figure label="Recorded labour (28d)" value={ops.labor_hours_28d ?? "—"} suffix="hours" />
            <div className="grid grid-cols-2 gap-2">
              <Figure label="Hours per person" value={ops.hours_per_person ?? "—"} suffix="h" />
              <Figure label="People with hours" value={ops.people_with_hours ?? "—"} />
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-500 leading-relaxed">
            No labour data is connected for this organisation, so workload cannot be shown here.
          </p>
        )}
      </div>
    </div>
  );
}

export function ParticipationTimeline({ days, windowDays }) {
  const list = days || [];
  const max = Math.max(1, ...list.map((d) => d.check_ins || 0));

  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
        Check-ins by day ({windowDays ?? 14}d)
      </p>
      <div className="flex items-end gap-1 h-12">
        {list.map((d) => (
          <div
            key={d.date}
            className="flex-1 rounded-sm bg-indigo-300"
            title={`${d.date}: ${d.check_ins} check-in${d.check_ins === 1 ? "" : "s"}`}
            style={{
              height: `${Math.max(6, ((d.check_ins || 0) / max) * 100)}%`,
              opacity: d.check_ins ? 1 : 0.3,
            }}
          />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-1">
        <span>{list[0]?.date || ""}</span>
        <span>{list[list.length - 1]?.date || ""}</span>
      </div>
    </div>
  );
}

const TYPE_LABEL = {
  roster: "Roster identity",
  registered: "App user",
  unregistered: "Not in roster",
};

export function PeopleTable({ people, emptyLabel = "Nobody is assigned yet." }) {
  const rows = people || [];
  if (!rows.length) return <p className="text-xs text-gray-500 italic">{emptyLabel}</p>;

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[580px]">
        <div className="grid grid-cols-[1.5fr_1.2fr_1.2fr_1fr_0.6fr] gap-2 px-1 pb-2 border-b border-gray-100">
          {["Person", "Role", "Accounts", "Checked in (14d)", "Hours"].map((h) => (
            <p key={h} className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
              {h}
            </p>
          ))}
        </div>
        {rows.map((p) => (
          <div
            key={p.email}
            className="grid grid-cols-[1.5fr_1.2fr_1.2fr_1fr_0.6fr] gap-2 px-1 py-2 border-b border-gray-50 last:border-0 items-center"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-900 truncate" title={p.email}>
                {p.name}
              </p>
              <p className="text-[10px] text-gray-400">{TYPE_LABEL[p.type] || p.type}</p>
            </div>
            <p className="text-xs text-gray-600 truncate" title={p.role}>
              {p.role}
            </p>
            <p className="text-xs text-gray-600 truncate" title={(p.accounts || []).join(", ")}>
              {(p.accounts || []).length ? p.accounts.join(", ") : "Unassigned"}
            </p>
            <p className={`text-xs ${p.participating_14d ? "text-emerald-700" : "text-gray-400"}`}>
              {p.participating_14d ? `${p.check_ins_14d} · ${p.last_check_in}` : "none"}
            </p>
            <p className="text-xs text-gray-600">
              {p.hours_28d == null ? <span className="text-gray-400">—</span> : `${p.hours_28d} h`}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
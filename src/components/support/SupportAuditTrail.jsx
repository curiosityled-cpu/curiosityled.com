import React from "react";
import { ShieldCheck, User, Wrench, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

const DECISION_STYLE = {
  proposed: "bg-blue-100 text-blue-800 border-blue-200",
  executed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  failed: "bg-red-100 text-red-800 border-red-200",
  denied: "bg-amber-100 text-amber-800 border-amber-200",
  rejected: "bg-gray-100 text-gray-700 border-gray-200",
};

const SOURCE_ICON = {
  user_self_service: User,
  support_repair: Wrench,
};

/**
 * The audit trail for one case. Read-only by design: these rows are written by
 * the help backend and can never be edited or deleted from the app.
 */
export default function SupportAuditTrail({ rows = [] }) {
  if (!rows.length) {
    return (
      <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">
        No fixes or changes have been recorded against this case.
      </p>
    );
  }

  return (
    <ol className="space-y-2">
      {rows.map((row) => {
        const Icon = SOURCE_ICON[row.source] || ShieldCheck;
        const when = row.executed_at || row.proposed_at;
        return (
          <li key={row.id} className="rounded-lg border border-border bg-card px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Icon className="h-3 w-3 text-muted-foreground" />
              <span className="text-[11px] font-semibold text-foreground">{row.action_label || row.action_key}</span>
              <span
                className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${
                  DECISION_STYLE[row.decision] || DECISION_STYLE.proposed
                }`}
              >
                {row.decision}
              </span>
              <span className="ml-auto text-[10px] text-muted-foreground">
                {when ? format(new Date(when), "d MMM, HH:mm") : ""}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 text-[10px] text-muted-foreground">
              <p>
                By {row.actor_email}
                {row.actor_role ? ` (${row.actor_role})` : ""}
                {row.target_user_email && row.target_user_email !== row.actor_email
                  ? ` · about ${row.target_user_email}`
                  : ""}
              </p>
              {row.target_scope && <p>Scope: {row.target_scope}</p>}
              {row.authorization_basis && <p>Allowed by: {row.authorization_basis}</p>}
              {row.result_summary && <p className="text-foreground">{row.result_summary}</p>}
              {row.error && (
                <p className="flex items-start gap-1 text-red-600">
                  <AlertTriangle className="mt-0.5 h-2.5 w-2.5 flex-shrink-0" />
                  {row.error}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
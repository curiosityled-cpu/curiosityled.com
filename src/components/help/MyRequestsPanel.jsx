import React from "react";
import { Link } from "react-router-dom";
import { Inbox, Loader2, ChevronRight } from "lucide-react";
import { format } from "date-fns";

const STATUS_STYLE = {
  open: "bg-amber-100 text-amber-800 border-amber-200",
  in_progress: "bg-blue-100 text-blue-800 border-blue-200",
  waiting_on_user: "bg-purple-100 text-purple-800 border-purple-200",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Needs your reply",
  resolved: "Resolved",
  closed: "Closed",
};

/**
 * The person's own escalated requests, and only their own. Each row carries the
 * reference they were given so they can quote it, and the current state.
 */
export default function MyRequestsPanel({ cases = [], loading = false, error = null }) {
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your requests…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16 text-center text-sm text-muted-foreground">
        {error}
      </div>
    );
  }

  if (!cases.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted">
          <Inbox className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">No requests yet</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          If Atreus can't solve something, you can send it to the support team from the Ask Atreus tab.
          Anything you send appears here with a reference.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      <ul className="mx-auto max-w-2xl space-y-2">
        {cases.map((item) => (
          <li key={item.id}>
            <Link
              to={`/help/request/${item.id}`}
              className="group flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/50"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                    {item.case_reference}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      STATUS_STYLE[item.status] || STATUS_STYLE.open
                    }`}
                  >
                    {STATUS_LABEL[item.status] || item.status}
                  </span>
                </div>
                <p className="truncate text-sm font-medium text-foreground">{item.subject}</p>
                {item.summary && (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.summary}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Sent {item.created_date ? format(new Date(item.created_date), "d MMM yyyy, HH:mm") : ""}
                  {item.last_response_at
                    ? ` · updated ${format(new Date(item.last_response_at), "d MMM")}`
                    : ""}
                </p>
              </div>
              <ChevronRight className="mt-1 h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
import React from "react";
import { Loader2, Inbox } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Waiting on user",
  resolved: "Resolved",
  closed: "Closed",
};

const STATUS_DOT = {
  open: "bg-amber-500",
  in_progress: "bg-blue-500",
  waiting_on_user: "bg-purple-500",
  resolved: "bg-emerald-500",
  closed: "bg-gray-400",
};

export default function SupportCaseList({ cases = [], selectedId, onSelect, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
        Loading cases…
      </div>
    );
  }

  if (!cases.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
        <Inbox className="mb-2 h-5 w-5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">No cases match this view.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {cases.map((item) => {
        const active = item.id === selectedId;
        return (
          <li key={item.id}>
            <button
              onClick={() => onSelect(item.id)}
              className={cn(
                "w-full px-3 py-2.5 text-left transition-colors",
                active ? "bg-muted" : "hover:bg-muted/60"
              )}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <span className={cn("h-1.5 w-1.5 flex-shrink-0 rounded-full", STATUS_DOT[item.status] || STATUS_DOT.open)} />
                <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                  {item.case_reference}
                </span>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  {STATUS_LABEL[item.status] || item.status}
                </span>
              </div>
              <p className="truncate text-xs font-medium text-foreground">{item.subject}</p>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                {item.user_email}
                {item.created_date ? ` · ${format(new Date(item.created_date), "d MMM")}` : ""}
              </p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
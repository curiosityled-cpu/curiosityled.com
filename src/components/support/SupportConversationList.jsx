import React from "react";
import { Loader2, MessagesSquare } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function SupportConversationList({ conversations = [], selectedId, onSelect, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
        Loading conversations…
      </div>
    );
  }

  if (!conversations.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
        <MessagesSquare className="mb-2 h-5 w-5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">No conversations match this view.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {conversations.map((conversation) => (
        <li key={conversation.id}>
          <button
            onClick={() => onSelect(conversation.id)}
            className={cn(
              "w-full px-3 py-2.5 text-left transition-colors",
              conversation.id === selectedId ? "bg-muted" : "hover:bg-muted/60"
            )}
          >
            <p className="truncate text-xs font-medium text-foreground">
              {conversation.title || "Help conversation"}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
              {conversation.user_email}
              {conversation.case_reference ? ` · ${conversation.case_reference}` : ""}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
              {conversation.message_count || 0} turns
              {conversation.last_activity
                ? ` · ${format(new Date(conversation.last_activity), "d MMM, HH:mm")}`
                : ""}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}
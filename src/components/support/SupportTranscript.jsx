import React from "react";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import HelpMessageBubble from "@/components/help/HelpMessageBubble";

export default function SupportTranscript({ conversation, loading }) {
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16 text-xs text-muted-foreground">
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
        Loading transcript…
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16 text-center text-xs text-muted-foreground">
        Pick a conversation to read what the person was told.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-shrink-0 border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-foreground">{conversation.title || "Help conversation"}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {conversation.user_email}
          {conversation.page_context?.page_label ? ` · ${conversation.page_context.page_label}` : ""}
          {conversation.case_reference ? ` · ${conversation.case_reference}` : ""}
          {conversation.last_activity
            ? ` · ${format(new Date(conversation.last_activity), "d MMM yyyy, HH:mm")}`
            : ""}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {(conversation.messages || []).map((message, index) => (
          <HelpMessageBubble key={index} message={message} />
        ))}
        {!(conversation.messages || []).length && (
          <p className="text-center text-xs text-muted-foreground">This conversation has no turns yet.</p>
        )}
      </div>
    </div>
  );
}
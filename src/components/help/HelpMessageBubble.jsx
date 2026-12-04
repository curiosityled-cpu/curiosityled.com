import React from "react";
import ReactMarkdown from "react-markdown";
import { Brain, User, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One turn in a Help conversation. Assistant answers are rendered as markdown
 * and carry the sources they were grounded in, so the reader can tell what the
 * answer was built from rather than taking it on trust.
 */
export default function HelpMessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-2.5", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Brain className="h-3.5 w-3.5 text-primary" />
        </div>
      )}

      <div className={cn("min-w-0 max-w-[85%] space-y-2", isUser && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
            isUser
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm border border-border bg-card text-card-foreground"
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none text-sm leading-relaxed prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-headings:mt-3 prose-headings:mb-1.5 prose-strong:text-foreground dark:prose-invert">
              <ReactMarkdown
                components={{
                  a: ({ node, ...props }) => (
                    <a {...props} target="_blank" rel="noreferrer" className="underline" />
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!!message.sources?.length && (
          <div className="flex flex-wrap items-center gap-1.5 pl-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Based on
            </span>
            {message.sources.map((source, idx) => (
              <span
                key={`${source}-${idx}`}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              >
                <BookOpen className="h-2.5 w-2.5" />
                {source}
              </span>
            ))}
          </div>
        )}

        {message.uncertain && (
          <p className="pl-0.5 text-[11px] italic text-muted-foreground">
            Atreus is not fully certain about this one — it may need a person to confirm.
          </p>
        )}
      </div>

      {isUser && (
        <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-muted">
          <User className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect, useRef } from "react";
import { Send, Loader2, LifeBuoy, Sparkles, ShieldCheck, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import HelpMessageBubble from "./HelpMessageBubble";
import HelpActionProposal from "./HelpActionProposal";
import HelpEscalateDialog from "./HelpEscalateDialog";
import { cn } from "@/lib/utils";

const GREETING = `I'm Atreus, in **Help mode**. I can explain how the app works, look at what's happening on the page you're on, and carry out a small set of fixes for you — but only after you approve them.

Tell me what you were trying to do, and what happened instead.`;

const STARTERS = [
  "Why can't I see someone's check-in?",
  "A course won't mark as complete",
  "My 1:1 isn't showing in my calendar",
  "How do I change my notification settings?",
];

/**
 * The Help conversation surface. It holds no authority of its own: every answer,
 * every fix and every escalation goes through the handlers passed in, and the
 * server re-checks permission before it acts.
 */
export default function HelpChat({ context = {}, ask, confirmAction, escalate, className }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: GREETING }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [escalateSummary, setEscalateSummary] = useState("");
  const [escalating, setEscalating] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  const history = () =>
    messages
      .filter((m) => m.role === "user" || m.content)
      .map((m) => ({ role: m.role, content: m.content }));

  const send = async (raw) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const reply = await ask(text, next);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply.content,
          sources: reply.sources || [],
          uncertain: !!reply.uncertain,
          action_proposal: reply.action_proposal || null,
          action_status: reply.action_proposal ? "idle" : undefined,
          action_result: null,
          can_escalate: !!reply.can_escalate,
          escalation_summary: reply.escalation_summary || "",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I couldn't reach the help service just now. Try again in a moment, or send this to the support team and they'll pick it up.",
          can_escalate: true,
          escalation_summary: text,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const runFix = async (index) => {
    const target = messages[index];
    if (!target?.action_proposal) return;

    setMessages((prev) =>
      prev.map((m, i) => (i === index ? { ...m, action_status: "running" } : m))
    );

    try {
      const result = await confirmAction(target.action_proposal, history());
      setMessages((prev) =>
        prev.map((m, i) =>
          i === index
            ? { ...m, action_status: result?.ok ? "done" : "failed", action_result: result }
            : m
        )
      );
    } catch (error) {
      setMessages((prev) =>
        prev.map((m, i) =>
          i === index
            ? {
                ...m,
                action_status: "failed",
                action_result: { message: error?.message || "The change could not be applied." },
              }
            : m
        )
      );
    }
  };

  const cancelFix = (index) => {
    setMessages((prev) =>
      prev.map((m, i) => (i === index ? { ...m, action_status: "cancelled" } : m))
    );
  };

  const openEscalation = (message) => {
    setEscalateSummary(message?.escalation_summary || "");
    setEscalateOpen(true);
  };

  const submitEscalation = async (text) => {
    setEscalating(true);
    try {
      const result = await escalate(text, history());
      setEscalateOpen(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result?.ok
            ? `Sent. Your reference is **${result.case_reference}**. You can follow its status under **My requests**, and you'll get a notification when it's updated.`
            : `I couldn't send that just now. ${result?.message || "Please try again shortly."}`,
        },
      ]);
    } catch (error) {
      setEscalateOpen(false);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "I couldn't send that just now. Please try again shortly." },
      ]);
    } finally {
      setEscalating(false);
    }
  };

  const showStarters = messages.length === 1;

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      {/* Context strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-4 py-2">
        <Badge variant="outline" className="gap-1 border-primary/30 text-[10px] font-semibold text-primary">
          <LifeBuoy className="h-2.5 w-2.5" />
          Help mode
        </Badge>
        <span className="text-[11px] text-muted-foreground">
          Looking at <span className="font-medium text-foreground">{context.pageLabel || "this page"}</span>
        </span>
        {context.userRole && (
          <span className="text-[11px] text-muted-foreground">· {context.userRole}</span>
        )}
        <span className="ml-auto hidden items-center gap-1 text-[10px] text-muted-foreground sm:flex">
          <ShieldCheck className="h-3 w-3" />
          Conversations may be reviewed by administrators
        </span>
      </div>

      {/* Thread */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((message, index) => (
          <React.Fragment key={index}>
            <HelpMessageBubble message={message} />

            {message.action_proposal && message.action_status !== "cancelled" && (
              <HelpActionProposal
                action={message.action_proposal}
                status={message.action_status}
                result={message.action_result}
                onConfirm={() => runFix(index)}
                onCancel={() => cancelFix(index)}
              />
            )}

            {message.role === "assistant" && message.can_escalate && index === messages.length - 1 && (
              <div className="ml-9">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEscalation(message)}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  Still stuck? Send to support
                </Button>
              </div>
            )}
          </React.Fragment>
        ))}

        {showStarters && (
          <div className="ml-9 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Common starting points
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  onClick={() => send(starter)}
                  className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {busy && (
          <div className="ml-9 flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Checking the help library and this page…
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-border bg-card px-4 py-3">
        <div className="flex items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            disabled={busy}
            placeholder="Describe what you're trying to do, or what went wrong…"
            className="min-h-[44px] flex-1 resize-none text-sm"
          />
          <Button
            onClick={() => send()}
            disabled={!input.trim() || busy}
            size="icon"
            className="h-[44px] w-[44px] flex-shrink-0"
            aria-label="Send"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground">
          <Sparkles className="h-2.5 w-2.5" />
          Answers come from the help library and the app's own documentation. Atreus will say when it isn't sure.
        </p>
      </div>

      <HelpEscalateDialog
        open={escalateOpen}
        onOpenChange={setEscalateOpen}
        summary={escalateSummary}
        context={context}
        submitting={escalating}
        onConfirm={submitEscalation}
      />
    </div>
  );
}
import React, { useState } from "react";
import { Brain, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

const REPLIES = [
  "Stay with that for a moment. What made you choose it in the moment, rather than afterwards?",
  "Say more about what you noticed in the room before you spoke.",
  "If you ran that again tomorrow, which sentence would you change?",
  "What would the person on the other side of that conversation say you did well?",
];

/** Conversational activity: a scripted exchange, clearly labelled as mock. */
export default function TheaterApplyConversation({ mission }) {
  const opening =
    mission.content?.opening ||
    `Let's work through “${mission.title}”. What is the part of this you would least want to be asked about?`;
  const [messages, setMessages] = useState([{ role: "atreus", text: opening }]);
  const [draft, setDraft] = useState("");

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setMessages((prev) => {
      const next = [...prev, { role: "learner", text }];
      const reply = REPLIES[Math.floor((next.length - 1) / 2) % REPLIES.length];
      return [...next, { role: "atreus", text: reply }];
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-violet-800">
        <Brain className="h-3.5 w-3.5" />
        Mock Atreus · scripted replies, no live model is called
      </div>

      <div className="max-h-[19rem] space-y-2 overflow-y-auto rounded-xl border border-border bg-muted/30 p-3">
        {messages.map((message, i) => (
          <div
            key={i}
            className={
              message.role === "learner"
                ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#0202ff] px-3 py-2 text-[13px] leading-relaxed text-white"
                : "mr-auto max-w-[88%] rounded-2xl rounded-bl-sm border border-border bg-card px-3 py-2 text-[13px] leading-relaxed"
            }
          >
            {message.text}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <label htmlFor="lj-theater-reply" className="sr-only">
          Your reply
        </label>
        <textarea
          id="lj-theater-reply"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={2}
          placeholder="Say what you would actually say…"
          className="min-h-[3rem] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
        />
        <Button
          onClick={send}
          disabled={!draft.trim()}
          aria-label="Send reply"
          className="h-auto w-11 shrink-0 bg-[#0202ff] text-white hover:bg-[#0101dd]"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
import React from "react";
import {
  Activity,
  Calendar,
  FolderOpen,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Phone,
  Search,
  Send,
  Smile,
  Users,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DemoControl from "@/components/explore/demo/DemoControl";

const RAIL = [
  { icon: Activity, label: "Activity" },
  { icon: MessageSquare, label: "Chat" },
  { icon: Users, label: "Teams" },
  { icon: Calendar, label: "Calendar" },
  { icon: Phone, label: "Calls" },
  { icon: FolderOpen, label: "Files" },
];

function Message({ name, initials, time, color = "#8764b8", bot, children }) {
  return (
    <div className="flex gap-2.5">
      <span
        className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {bot ? "A" : initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] leading-none text-[#242424]">
          <span className="font-bold">{name}</span>
          {bot && (
            <span className="rounded bg-[#eef0fc] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#5b5fc7]">
              App
            </span>
          )}
          <span className="text-[10px] text-[#707070]">{time}</span>
        </p>
        <div className="mt-1.5">{children}</div>
      </div>
    </div>
  );
}

function AdaptiveCard({ children, className }) {
  return (
    <div
      className={cn(
        "max-w-md overflow-hidden rounded-lg border border-[#e1dfdd] bg-white shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

export default function TeamsScreen({ variant = "checkin-card", activeAction, onAction, onInert }) {
  const isChat = variant === "welcome" || variant === "conversation";
  const railActive = isChat ? "Chat" : "Teams";

  return (
    <div className="min-h-[calc(100vh-2.5rem)] bg-[#1f1f1f] px-2 py-3 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-lg shadow-2xl">
        {/* App bar */}
        <div className="flex h-10 items-center gap-3 bg-[#464775] px-3 text-white">
          <div className="flex gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/35" />
            <span className="h-2 w-2 rounded-full bg-white/35" />
            <span className="h-2 w-2 rounded-full bg-white/35" />
          </div>
          <span className="text-[11px] font-semibold tracking-wide">Microsoft Teams</span>
          <div className="mx-auto hidden w-64 items-center gap-1.5 rounded bg-white/15 px-2 py-1 text-[10.5px] text-white/70 sm:flex">
            <Search className="h-3 w-3" />
            Search
          </div>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8764b8] text-[10px] font-bold">
            D
          </span>
        </div>

        <div className="flex min-h-[540px] bg-[#f5f5f5]">
          {/* App rail */}
          <div className="hidden w-14 flex-col items-center gap-1 bg-[#201f1f] py-3 sm:flex">
            {RAIL.map((item) => {
              const Icon = item.icon;
              const active = item.label === railActive;
              return (
                <div
                  key={item.label}
                  className={cn(
                    "flex w-10 flex-col items-center gap-0.5 rounded py-1.5",
                    active ? "bg-white/10" : ""
                  )}
                >
                  <Icon
                    className={cn("h-4 w-4", active ? "text-[#a9a7ff]" : "text-white/55")}
                  />
                  <span className="text-[8px] text-white/45">{item.label}</span>
                  {active && <span className="h-0.5 w-5 rounded-full bg-[#a9a7ff]" />}
                </div>
              );
            })}
          </div>

          {/* Chat / team list */}
          <div className="hidden w-56 flex-col border-r border-black/5 bg-[#fafafa] p-2.5 md:flex">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#616161]">
              {isChat ? "Chat" : "Your teams"}
            </p>

            {isChat ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center gap-2 rounded bg-[#e8ebfa] px-2 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0202ff] text-[10px] font-bold text-white">
                    A
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold text-[#242424]">Atreus</p>
                    <p className="truncate text-[10px] text-[#707070]">Your practice partner</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded px-2 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8764b8] text-[9px] font-bold text-white">
                    MB
                  </span>
                  <p className="truncate text-[11.5px] text-[#424242]">Marcus Bell</p>
                </div>
              </div>
            ) : (
              <div className="mt-2 space-y-1">
                <div className="rounded px-2 py-1.5">
                  <p className="text-[11.5px] font-semibold text-[#242424]">Operations</p>
                  <div className="mt-1 space-y-0.5">
                    <div className="rounded bg-[#e8ebfa] px-2 py-1 text-[11px] font-semibold text-[#444791]">
                      # Shift A
                    </div>
                    <p className="px-2 py-1 text-[11px] text-[#424242]"># Shift B</p>
                    <p className="px-2 py-1 text-[11px] text-[#424242]"># Atreus</p>
                  </div>
                </div>
                <div className="rounded px-2 py-1.5">
                  <p className="text-[11.5px] font-semibold text-[#242424]">Warehouse B</p>
                  <p className="mt-1 px-2 py-1 text-[11px] text-[#424242]"># Floor</p>
                </div>
              </div>
            )}

            <div className="mt-auto rounded border border-[#e1dfdd] bg-white px-2 py-1.5">
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#707070]">
                Connected
              </p>
              <p className="mt-0.5 text-[10.5px] leading-tight text-[#424242]">
                Curiosity Led · Operations tenant
              </p>
            </div>
          </div>

          {/* Conversation */}
          <div className="flex min-w-0 flex-1 flex-col bg-white">
            <div className="flex items-start gap-2 border-b border-[#e1dfdd] px-4 pb-2 pt-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#242424]">
                  {isChat ? "Atreus" : "# Shift A"}
                  {isChat && (
                    <span className="rounded bg-[#eef0fc] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#5b5fc7]">
                      App
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[10.5px] text-[#707070]">
                  {isChat ? "1:1 chat · nothing shared with your manager" : "Operations · 34 members"}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[#616161]">
                <Video className="h-3.5 w-3.5" />
                <Phone className="h-3.5 w-3.5" />
                <MoreHorizontal className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-4 bg-[#fafafa] p-4">
              {variant === "checkin-card" && (
                <>
                  <Message name="Aisha Rahman" initials="AR" time="05:41" color="#8764b8">
                    <p className="text-[12.5px] leading-[1.5] text-[#242424]">
                      Morning all — inbound is late again. Two pickers down on this shift.
                    </p>
                  </Message>

                  <Message name="Atreus" bot time="05:45">
                    <AdaptiveCard>
                      <div className="flex items-center gap-2 border-b border-[#e1dfdd] px-3 py-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#0202ff] text-[10px] font-bold text-white">
                          A
                        </span>
                        <p className="text-[11.5px] font-semibold text-[#242424]">
                          Morning check-in
                        </p>
                        <span className="ml-auto text-[10px] text-[#707070]">40 seconds</span>
                      </div>
                      <div className="px-3 py-2.5">
                        <p className="text-[12px] leading-[1.5] text-[#242424]">
                          Shift A · five quick measures. Your manager sees the summary, not your
                          notes.
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          <DemoControl
                            id="teams-checkin"
                            activeAction={activeAction}
                            onAction={onAction}
                            onInert={onInert}
                            className="rounded bg-[#5b5fc7] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#4f52b2]"
                          >
                            Start check-in
                          </DemoControl>
                          <span className="rounded border border-[#d1d1d1] px-3 py-1.5 text-[11.5px] font-medium text-[#424242]">
                            Later
                          </span>
                        </div>
                      </div>
                    </AdaptiveCard>
                    <p className="mt-1 text-[10px] text-[#707070]">
                      Posted to Shift A · also sent to 12 people by chat
                    </p>
                  </Message>
                </>
              )}

              {variant === "welcome" && (
                <>
                  <Message name="Atreus" bot time="08:02">
                    <p className="text-[12.5px] leading-[1.55] text-[#242424]">
                      Welcome, Ruby. Week one is five short modules, in order. The first takes six
                      minutes, and you can ask me anything in this chat.
                    </p>
                    <AdaptiveCard className="mt-2">
                      <div className="flex items-center gap-2 border-b border-[#e1dfdd] px-3 py-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#0202ff] text-[10px] font-bold text-white">
                          A
                        </span>
                        <p className="text-[11.5px] font-semibold text-[#242424]">
                          Week one · Warehouse associate
                        </p>
                      </div>
                      <div className="px-3 py-2.5">
                        <ul className="space-y-1.5">
                          {[
                            "Your first shift · 6 min",
                            "Reading the pick sheet · 8 min",
                            "When a load is late · 7 min",
                          ].map((line, i) => (
                            <li key={line} className="flex items-center gap-2 text-[11.5px] text-[#242424]">
                              <span
                                className={cn(
                                  "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold",
                                  i < 2
                                    ? "bg-[#dff6dd] text-[#107c10]"
                                    : "bg-[#eef0fc] text-[#5b5fc7]"
                                )}
                              >
                                {i + 1}
                              </span>
                              {line}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-2.5">
                          <DemoControl
                            id="teams-open"
                            activeAction={activeAction}
                            onAction={onAction}
                            onInert={onInert}
                            className="rounded bg-[#5b5fc7] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#4f52b2]"
                          >
                            Open week one
                          </DemoControl>
                        </div>
                      </div>
                    </AdaptiveCard>
                  </Message>
                </>
              )}

              {variant === "conversation" && (
                <>
                  <Message name="Atreus" bot time="07:14">
                    <p className="text-[12.5px] leading-[1.55] text-[#242424]">
                      Marcus has rated load high four days running. Want to rehearse the
                      conversation before you have it?
                    </p>
                  </Message>

                  <div className="ml-auto flex max-w-[85%] gap-2.5">
                    <div className="rounded-2xl rounded-tr-sm bg-[#eef0fc] px-3 py-2">
                      <p className="text-[12.5px] leading-[1.5] text-[#242424]">
                        Yes — he'll open with “we're just short-staffed”.
                      </p>
                    </div>
                    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#0f6cbd] text-[10px] font-bold text-white">
                      PR
                    </span>
                  </div>

                  <Message name="Atreus" bot time="07:15">
                    <p className="text-[12.5px] leading-[1.55] text-[#242424]">
                      Then don't argue the staffing — it is true, and it isn't his to fix. Ask what
                      he would drop if the week stayed like this. What's your first line?
                    </p>
                  </Message>
                </>
              )}

              {variant === "recognition" && (
                <>
                  <Message name="Atreus" bot time="17:20">
                    <AdaptiveCard>
                      <div className="flex items-center gap-2 border-b border-[#e1dfdd] px-3 py-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#5b5fc7] text-[10px] font-bold text-white">
                          ★
                        </span>
                        <p className="text-[11.5px] font-semibold text-[#242424]">
                          Badge unlocked · First full week
                        </p>
                      </div>
                      <div className="px-3 py-2.5">
                        <p className="text-[12px] leading-[1.5] text-[#242424]">
                          Shift A checked in five days running. 14 of 14 people, one conversation
                          logged.
                        </p>
                        <div className="mt-2.5">
                          <DemoControl
                            id="open-achievements"
                            activeAction={activeAction}
                            onAction={onAction}
                            onInert={onInert}
                            className="rounded bg-[#5b5fc7] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#4f52b2]"
                          >
                            See the leaderboard
                          </DemoControl>
                        </div>
                      </div>
                    </AdaptiveCard>
                    <p className="mt-1 text-[10px] text-[#707070]">
                      Posted to Shift A · no individual scores shown
                    </p>
                  </Message>
                </>
              )}
            </div>

            {/* Composer. In the rehearsal the reply is already drafted, so the
                send control is the one thing left to press. */}
            <div className="border-t border-[#e1dfdd] px-3 py-2">
              <div className="flex items-center gap-2 rounded border border-[#d1d1d1] px-2 py-1.5">
                <Smile className="h-3.5 w-3.5 text-[#616161]" />
                <Paperclip className="h-3.5 w-3.5 text-[#616161]" />
                {variant === "conversation" ? (
                  <span className="flex-1 text-[11.5px] text-[#242424]">
                    If the week stayed like this, what would you drop first?
                  </span>
                ) : (
                  <span className="flex-1 text-[11.5px] text-[#9a9a9a]">Type a message</span>
                )}
                {variant === "conversation" ? (
                  <DemoControl
                    id="teams-reply"
                    activeAction={activeAction}
                    onAction={onAction}
                    onInert={onInert}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#5b5fc7] text-white hover:bg-[#4f52b2]"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </DemoControl>
                ) : (
                  <Send className="h-3.5 w-3.5 text-[#5b5fc7]" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mx-auto mt-3 max-w-5xl px-2 text-[11px] text-white/40">
        Microsoft Teams surface, rendered here so the walkthrough can show the channel — not just the
        web app.
      </p>
    </div>
  );
}
import React from "react";
import { ArrowLeft, MoreHorizontal, Paperclip, Phone, Send, Smile, Video } from "lucide-react";
import PhoneFrame from "@/components/explore/demo/screens/PhoneFrame";
import DemoControl from "@/components/explore/demo/DemoControl";

/**
 * Teams on a phone: the message that reaches the floor before a shift.
 *
 * Nothing here asks the worker to install anything — the card carries a private
 * link, and the next step opens it.
 */
export default function TeamsMobileScreen({ activeAction, onAction, onInert }) {
  return (
    <PhoneFrame caption="Microsoft Teams on the worker's own phone — the same surface the shift already reads.">
      <div className="flex h-[600px] flex-col">
        {/* Chat header */}
        <div className="flex items-center gap-2 border-b border-[#e1dfdd] bg-white px-2.5 py-2">
          <ArrowLeft className="h-4 w-4 flex-shrink-0 text-[#424242]" />
          <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#0202ff] text-[10px] font-bold text-white">
            A
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-[12px] font-bold leading-none text-[#242424]">
              Atreus
              <span className="rounded bg-[#eef0fc] px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-[#5b5fc7]">
                App
              </span>
            </p>
            <p className="mt-0.5 truncate text-[9px] text-[#707070]">
              1:1 chat · nothing shared with your manager
            </p>
          </div>
          <Video className="h-3.5 w-3.5 flex-shrink-0 text-[#616161]" />
          <Phone className="h-3.5 w-3.5 flex-shrink-0 text-[#616161]" />
          <MoreHorizontal className="h-3.5 w-3.5 flex-shrink-0 text-[#616161]" />
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#fafafa] p-3">
          <div className="flex justify-center">
            <span className="rounded-full bg-white px-2 py-0.5 text-[9px] text-[#707070] shadow-sm">
              Today
            </span>
          </div>

          <div className="flex gap-2">
            <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#8764b8] text-[9px] font-bold text-white">
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] text-[#707070]">Atreus · 05:45</p>
              <p className="mt-1 text-[11.5px] leading-[1.45] text-[#242424]">
                Morning Marcus. Before you clock in — five quick measures, forty seconds. Your
                manager sees the summary, never your notes.
              </p>

              <div className="mt-2 overflow-hidden rounded-lg border border-[#e1dfdd] bg-white shadow-sm">
                <div className="flex items-center gap-1.5 border-b border-[#e1dfdd] px-2.5 py-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0202ff] text-[8.5px] font-bold text-white">
                    A
                  </span>
                  <p className="text-[10.5px] font-semibold text-[#242424]">Morning check-in</p>
                  <span className="ml-auto text-[9px] text-[#707070]">40 sec</span>
                </div>
                <div className="px-2.5 py-2">
                  <p className="text-[10.5px] leading-[1.45] text-[#424242]">
                    Shift A · no sign-in needed. This link is yours alone.
                  </p>
                  <div className="mt-2">
                    <DemoControl
                      id="teams-link"
                      activeAction={activeAction}
                      onAction={onAction}
                      onInert={onInert}
                      className="w-full rounded bg-[#5b5fc7] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4f52b2]"
                    >
                      Open the check-in
                    </DemoControl>
                  </div>
                </div>
              </div>

              <p className="mt-1 text-[9px] text-[#707070]">
                curiosityled.ai/ic-checkin · private link
              </p>
            </div>
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-[#e1dfdd] bg-white px-2.5 py-2">
          <div className="flex items-center gap-2 rounded border border-[#d1d1d1] px-2 py-1.5">
            <Smile className="h-3.5 w-3.5 text-[#616161]" />
            <Paperclip className="h-3.5 w-3.5 text-[#616161]" />
            <span className="flex-1 text-[10.5px] text-[#9a9a9a]">Type a message</span>
            <Send className="h-3.5 w-3.5 text-[#5b5fc7]" />
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
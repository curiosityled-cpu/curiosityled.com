import React from "react";

/**
 * A phone, because two of the acts happen on one.
 *
 * The frontline check-in is not an app the worker installs: it is a message in
 * Teams and a private link. Showing it inside a phone keeps the walkthrough
 * honest about where that person actually is.
 */
export default function PhoneFrame({ url, children, caption }) {
  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col items-center justify-center px-4 py-8">
      <div className="relative w-[332px] rounded-[2.4rem] border-[9px] border-[#0b0b12] bg-[#0b0b12] shadow-2xl">
        <div className="absolute left-1/2 top-1.5 z-20 h-1.5 w-16 -translate-x-1/2 rounded-full bg-black/60" />
        <div className="overflow-hidden rounded-[1.85rem] bg-white">
          <div className="flex items-center justify-between bg-[#0b0b12] px-4 pb-1 pt-2 text-[9.5px] font-semibold text-white/90">
            <span>05:45</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
              <span className="h-2 w-3 rounded-sm border border-white/60" />
            </span>
          </div>

          {url && (
            <div className="flex items-center gap-1.5 border-b border-[#e1dfdd] bg-[#f3f2f1] px-2.5 py-1.5">
              <span className="text-[8.5px] text-[#707070]">https://</span>
              <span className="truncate text-[9.5px] text-[#424242]">{url}</span>
            </div>
          )}

          {children}
        </div>
      </div>

      {caption && (
        <p className="mt-4 max-w-sm text-center text-[11px] leading-relaxed text-muted-foreground">
          {caption}
        </p>
      )}
    </div>
  );
}
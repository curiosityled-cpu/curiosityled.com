import React from "react";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepStyle } from "@/lib/journeyStepStyle";

/**
 * The chapter's activities as a deck.
 *
 * Used only when the artwork cannot hold the markers at a comfortable size — a
 * narrow frame, or more activities than the place can separate. It is the same
 * set of activities, in the same order, each a real 44 px button, so nothing
 * becomes unreachable when the environment cannot show it spatially.
 */
export default function ActivityDeck({ items = [], selectedKey, onSelect }) {
  if (!items.length) return null;

  return (
    <ul className="flex snap-x gap-1.5 overflow-x-auto pb-1.5">
      {items.map((item) => {
        const style = stepStyle(item.kind);
        const Icon = style.icon;
        const done = item.state === "completed";
        const locked = item.state === "locked";
        const selected = item.key === selectedKey;

        return (
          <li key={item.key} className="snap-start">
            <button
              type="button"
              onClick={() => onSelect?.(item.key)}
              aria-pressed={selected}
              className={cn(
                "flex min-h-[44px] w-[10.5rem] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]",
                selected
                  ? "border-[#0202ff] bg-[#0202ff]/5"
                  : "border-border bg-card hover:border-[#0202ff]/40"
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full",
                  done && "bg-emerald-500 text-white",
                  locked && "bg-muted text-muted-foreground",
                  !done && !locked && "bg-slate-900 text-white"
                )}
              >
                {done ? (
                  <Check className="h-3 w-3" aria-hidden />
                ) : locked ? (
                  <Lock className="h-3 w-3" aria-hidden />
                ) : (
                  <Icon className="h-3 w-3" aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold leading-tight text-foreground">
                  {item.title}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  {item.recommended && <span className="h-1.5 w-1.5 rounded-full bg-[#0202ff]" />}
                  {item.recommended ? "Next step" : done ? "Complete" : locked ? "Not open yet" : "Open"}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
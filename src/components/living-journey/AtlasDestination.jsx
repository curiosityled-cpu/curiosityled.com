import React from "react";
import { Check, Lock, Minus, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import {
  STATUS_DOT,
  destinationCopy,
  destinationFraming,
  destinationZone,
} from "@/lib/living-journey/atlas";

/**
 * One destination standing in the atlas, beside the one in focus.
 *
 * The artwork is the destination, not a thumbnail of it: the chapter's own world
 * is framed on the place its next work sits in, so two chapters sharing a world
 * still open on different ground. Every word — range, title, status, progress —
 * sits on the card surface under the image rather than over it, so titles stay
 * readable whatever the artwork is doing, and a future chapter keeps its
 * environment recognisable instead of being blacked out.
 *
 * Selecting a destination brings it into focus; it never navigates and never
 * moves the recommendation.
 */
export default function AtlasDestination({ row, state, isCurrent, shareIndex = 0, onFocus }) {
  const world = worldFor(row.chapter.worldId);
  const zone = destinationZone(row, state);
  const copy = destinationCopy(row, isCurrent, state);
  const framing = destinationFraming(zone, shareIndex, 1.34);
  const StatusIcon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : PlayCircle;

  return (
    <li className="relative flex min-w-[108px] shrink-0 grow-[0.55] basis-[108px]">
      <button
        type="button"
        onClick={() => onFocus(row.chapter.key)}
        aria-label={`View ${row.chapter.label}, ${row.chapter.range}, ${copy.chip}, ${copy.detail}`}
        className={cn(
          "group flex w-full flex-col overflow-hidden rounded-2xl border bg-card text-left",
          "transition-[transform,box-shadow,border-color] duration-300 motion-safe:hover:-translate-y-1",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]",
          isCurrent
            ? "border-[#0202ff] ring-2 ring-[#0202ff]/25 shadow-[0_18px_44px_-30px_rgba(2,2,255,0.9)]"
            : "border-border hover:border-foreground/25",
          copy.done && !isCurrent && "border-emerald-300",
          copy.locked && "border-dashed",
          copy.empty && !isCurrent && "border-amber-300/70"
        )}
      >
        <span className="relative block h-[120px] overflow-hidden bg-slate-900">
          {world?.image ? (
            <img
              src={world.image}
              alt=""
              aria-hidden
              className={cn(
                "absolute inset-0 h-full w-full object-cover",
                copy.locked && "saturate-[0.85] brightness-[0.97]"
              )}
              style={framing}
            />
          ) : (
            <span
              aria-hidden
              className={cn(
                "absolute inset-0 bg-gradient-to-br",
                world?.sceneTone || "from-[#101828] via-[#1b2233] to-[#080b12]"
              )}
            />
          )}
          {isCurrent && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-[#0202ff]" />}
        </span>

        <span className="flex flex-1 flex-col gap-1 p-2">
          <span className="flex items-center gap-1">
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[copy.tone])} />
            <span className="truncate text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              {row.chapter.range}
            </span>
          </span>

          <span className="line-clamp-2 text-[11.5px] font-extrabold leading-[1.18] tracking-tight">
            {row.chapter.label}
          </span>

          <span className="mt-auto flex items-center justify-between gap-1 pt-0.5 text-[9.5px] font-semibold text-muted-foreground">
            <span
              className={cn(
                "inline-flex items-center gap-1 truncate",
                isCurrent && "font-bold text-[#0202ff]"
              )}
            >
              <StatusIcon className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{copy.chip}</span>
            </span>
            <span className="shrink-0 tabular-nums">{row.progress.percent}%</span>
          </span>
        </span>
      </button>

      {/* A short stem onto the shared horizon: connection, not sequence. */}
      <span aria-hidden className="pointer-events-none absolute -bottom-4 left-1/2 h-4 w-px bg-border" />
    </li>
  );
}
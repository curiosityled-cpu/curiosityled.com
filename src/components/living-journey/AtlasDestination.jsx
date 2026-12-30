import React from "react";
import { Check, Lock, Minus, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { worldFor } from "@/lib/living-journey/worlds";
import { CHIP_TONE, destinationCopy, destinationZone } from "@/lib/living-journey/atlas";
import { ProgressBar } from "@/components/living-journey/MissionBadges";

/**
 * One destination in the atlas.
 *
 * The artwork is the destination, not a thumbnail of it: the chapter's own
 * environment is cropped to the place its next work sits in, so two chapters
 * sharing one world still stand on different ground. Scale carries the story —
 * the recommended chapter is the largest window in the field — while the chip
 * and the detail line say the same thing in words, so state never rests on
 * colour or size alone.
 *
 * A locked destination keeps its artwork legible: it is dimmed slightly and
 * marked, never blacked out, because a chapter ahead should still be worth
 * looking at.
 */
const HEIGHT = { current: 292, completed: 218, available: 206, locked: 190, empty: 190 };

export default function AtlasDestination({ row, index, state, isCurrent, onOpen, onPreview }) {
  const world = worldFor(row.chapter.worldId);
  const zone = destinationZone(row, state);
  const copy = destinationCopy(row, isCurrent, state);
  const StatusIcon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : PlayCircle;

  return (
    <li
      className={cn(
        "relative flex shrink-0 grow basis-0",
        isCurrent ? "min-w-[228px] grow-[2.4]" : "min-w-[126px]"
      )}
    >
      <button
        type="button"
        onClick={() => (copy.locked ? onPreview(row.chapter.key) : onOpen(row.chapter.key))}
        aria-label={`${row.chapter.label}, ${row.chapter.range}, ${copy.chip}, ${copy.detail}${
          copy.optionalOpen ? `, ${copy.optionalOpen} optional open` : ""
        }`}
        style={{ height: HEIGHT[copy.tone] }}
        className={cn(
          "group relative flex w-full flex-col overflow-hidden rounded-2xl border bg-slate-900 text-left",
          "transition-[transform,box-shadow,border-color] duration-300 motion-safe:hover:-translate-y-1",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]",
          copy.done && "border-emerald-400/50",
          copy.locked && "border-dashed border-white/25",
          copy.empty && "border-amber-300/60",
          copy.tone === "available" && "border-white/15",
          isCurrent &&
            "border-[#0202ff] shadow-[0_24px_64px_-32px_rgba(2,2,255,0.8)] ring-2 ring-[#0202ff]/25"
        )}
      >
        {world?.image ? (
          <img
            src={world.image}
            alt=""
            aria-hidden
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.05]",
              copy.locked && "saturate-[0.78] brightness-[0.94]"
            )}
            style={{ objectPosition: `${zone?.x ?? 50}% ${zone?.y ?? 50}%` }}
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

        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/10"
        />

        <span className="relative z-10 flex flex-1 flex-col justify-between p-3">
          <span className="flex items-start justify-between gap-1">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider backdrop-blur",
                CHIP_TONE[copy.tone]
              )}
            >
              <StatusIcon className="h-2.5 w-2.5" />
              {copy.chip}
            </span>
            <span className="text-[9.5px] font-bold tabular-nums tracking-[0.14em] text-white/55">
              {String(index + 1).padStart(2, "0")}
            </span>
          </span>

          <span>
            <span className="block text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/60">
              {row.chapter.range}
            </span>
            <span
              className={cn(
                "mt-1 block font-extrabold leading-[1.12] tracking-tight text-white",
                isCurrent ? "text-[19px] sm:text-[21px]" : "text-[13px]"
              )}
            >
              {row.chapter.label}
            </span>
            <span className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-white/70">
              <span className="truncate">
                {copy.detail}
                {copy.optionalOpen > 0 ? ` · ${copy.optionalOpen} optional` : ""}
              </span>
            </span>
            {!copy.empty && (
              <ProgressBar
                value={row.progress.percent}
                tone={copy.done ? "bg-emerald-400" : "bg-white"}
                className="mt-2 h-1 bg-white/20"
              />
            )}
          </span>
        </span>
      </button>

      {/* A short stem onto the shared horizon: connection, not sequence. */}
      <span aria-hidden className="pointer-events-none absolute -bottom-4 left-1/2 h-4 w-px bg-border" />
    </li>
  );
}
import React from "react";
import { ArrowRight, Check, Lock, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/living-journey/MissionBadges";
import { CHIP_TONE, STATUS_DOT, destinationCopy } from "@/lib/living-journey/destinationCopy";

/**
 * The Living Atlas as a list — the equivalent path, not a lesser one.
 *
 * Every chapter, its range, its status, its required progress and one action. This
 * is what the overview becomes when no theme is chosen, when the artwork cannot
 * load, and for anyone who prefers a list.
 */
export default function OverviewList({
  rows,
  state,
  selectedKey,
  recommendedKey,
  onSelect,
  onEnter,
  enterDisabled,
  enterNote,
}) {
  if (!rows.length) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="rounded-2xl border border-dashed border-border bg-card p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            No chapters
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            This journey has no chapters configured yet, so there is nowhere to go. Nothing has been
            invented to fill the space.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((row, index) => {
          const isCurrent = row.chapter.key === recommendedKey;
          const selected = row.chapter.key === selectedKey;
          const copy = destinationCopy(row, isCurrent, state);
          const StatusIcon = copy.done ? Check : copy.locked ? Lock : copy.empty ? Minus : ArrowRight;

          return (
            <li
              key={row.chapter.key}
              className={cn(
                "flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 transition-colors sm:px-4",
                selected ? "bg-[#0202ff]/5" : "hover:bg-muted/40"
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(row.chapter.key)}
                aria-pressed={selected}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-2"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-background text-[11px] font-bold tabular-nums text-muted-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-[14px] font-bold tracking-tight">{row.chapter.label}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                        Current
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[copy.tone])} />
                    <span className="font-semibold">{copy.chip}</span>
                    <span className="opacity-40">·</span>
                    {row.chapter.range}
                    <span className="opacity-40">·</span>
                    {copy.detail}
                  </span>
                </span>
              </button>

              <div className="hidden w-24 shrink-0 sm:block">
                {!copy.empty && (
                  <>
                    <ProgressBar
                      value={row.progress.percent}
                      tone={copy.done ? "bg-emerald-500" : "bg-[#0202ff]"}
                    />
                    <p className="mt-1 text-right text-[10px] font-bold tabular-nums text-muted-foreground">
                      {row.progress.percent}%
                    </p>
                  </>
                )}
              </div>

              <span
                className={cn(
                  "hidden shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider md:inline-flex",
                  CHIP_TONE[copy.tone]
                )}
              >
                <StatusIcon className="mr-1 h-2.5 w-2.5" />
                {copy.chip}
              </span>

              <button
                type="button"
                onClick={() => onEnter(row.chapter.key)}
                disabled={enterDisabled}
                aria-label={`${copy.action}: ${row.chapter.label}`}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11.5px] font-semibold transition-colors",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0202ff] focus-visible:ring-offset-2",
                  copy.locked
                    ? "border border-border bg-card text-foreground hover:bg-muted"
                    : "bg-[#0202ff] text-white hover:bg-[#0101dd]",
                  enterDisabled && "opacity-50"
                )}
              >
                {copy.locked && <Lock className="h-3 w-3" />}
                {copy.action}
              </button>
            </li>
          );
        })}
      </ul>

      {enterDisabled && enterNote && (
        <p className="mt-2 px-1 text-[11px] text-muted-foreground">{enterNote}</p>
      )}
    </div>
  );
}
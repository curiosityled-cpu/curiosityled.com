import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The journey as a story rather than a catalogue: where the learner has been,
 * where they are now, and what is still ahead — in milestone order, with the
 * recommended next step named once.
 *
 * Every stop is a real button: keyboard reachable, and it opens the chapter it
 * names without changing progress, eligibility or the recommendation.
 */

const SPINE = {
  completed: "bg-emerald-500",
  current: "bg-[#0202ff]",
  available: "bg-sky-400",
  locked: "bg-muted-foreground/30",
  empty: "bg-amber-400",
};

const NOTE = {
  completed: "Closed",
  current: "You are here",
  available: "Open now",
  locked: "Still ahead",
  empty: "Employer-led",
};

export default function JourneyStory({ derived, onOpenChapter }) {
  const { rows, recommendedKey } = derived;
  if (rows.length < 2) return null;

  const recommendedRow = rows.find((r) => r.chapter.key === recommendedKey) || null;
  const ahead = rows.filter((r) => r.status === "locked").length;

  return (
    <section
      aria-label="Where you are in this journey"
      className="rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight">Your year, in order</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {derived.progress.chaptersComplete} of {rows.length} milestones closed
            {ahead ? ` · ${ahead} still ahead` : ""}
          </p>
        </div>
        {recommendedRow && (
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0202ff]">
            <Sparkles className="h-3 w-3" /> Next: {recommendedRow.chapter.label}
          </p>
        )}
      </div>

      <ol className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {rows.map((row) => (
          <li key={row.chapter.key} className="min-w-[8.5rem] flex-1">
            <button
              type="button"
              onClick={() => onOpenChapter(row.chapter.key)}
              aria-label={`${row.chapter.label} — ${NOTE[row.status]}`}
              className={cn(
                "w-full rounded-xl px-1 py-1 text-left transition-colors",
                "hover:bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
              )}
            >
              <span className={cn("block h-1 w-full rounded-full", SPINE[row.status])} />
              <span className="mt-2 flex items-center gap-1.5">
                <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", SPINE[row.status])} />
                <span className="truncate text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {row.chapter.range}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-[12.5px] font-bold leading-snug">
                {row.chapter.label}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[10.5px] font-semibold",
                  row.status === "current" ? "text-[#0202ff]" : "text-muted-foreground"
                )}
              >
                {NOTE[row.status]}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
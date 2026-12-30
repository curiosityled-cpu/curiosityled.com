import React from "react";
import { ChevronLeft, ChevronRight, Compass, CornerDownRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DOT = {
  completed: "bg-emerald-500",
  current: "bg-[#0202ff]",
  available: "bg-sky-400",
  locked: "bg-muted-foreground/40",
  empty: "bg-amber-400",
};

/** Persistent chapter navigation: where you are, and the two ways to leave. */
export default function ChapterNavigator({
  derived,
  currentKey,
  recommendedKey,
  onSelect,
  onOverview,
  onPrev,
  onNext,
  onReturnToCurrent,
  readOnly,
}) {
  const index = derived.rows.findIndex((r) => r.chapter.key === currentKey);
  const prev = index > 0 ? derived.rows[index - 1] : null;
  const next = index >= 0 && index < derived.rows.length - 1 ? derived.rows[index + 1] : null;
  const isOnRecommended = currentKey === recommendedKey;

  return (
    <nav
      aria-label="Chapters"
      className="sticky top-[5.4rem] z-20 border-y border-border bg-background/90 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-3 py-2 sm:px-6">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 gap-1.5 px-2 text-xs font-semibold"
          onClick={onOverview}
        >
          <Compass className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Overview</span>
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {derived.rows.map((row, i) => {
            const active = row.chapter.key === currentKey;
            return (
              <button
                key={row.chapter.key}
                type="button"
                onClick={() => onSelect(row.chapter.key)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  active
                    ? "border-[#0202ff] bg-[#0202ff] text-white"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                )}
                title={`${row.chapter.label}${row.locked ? " — locked" : ""}`}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-white" : DOT[row.status])} />
                <span className="tabular-nums opacity-70">{i + 1}</span>
                <span className="max-w-[9rem] truncate">{row.chapter.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isOnRecommended && recommendedKey && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2 text-[11px] font-semibold"
              onClick={onReturnToCurrent}
              title="Go back to the chapter the journey recommends"
            >
              <CornerDownRight className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Current chapter</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={onPrev}
            disabled={!prev}
            aria-label={prev ? `Previous chapter: ${prev.chapter.label}` : "No previous chapter"}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={onNext}
            disabled={!next}
            aria-label={next ? `Next chapter: ${next.chapter.label}` : "No next chapter"}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {readOnly && (
        <p className="border-t border-amber-200 bg-amber-50 px-4 py-1 text-center text-[11px] font-semibold text-amber-800 sm:px-6">
          Read-only preview. Nothing on this page can be launched or marked complete.
        </p>
      )}
    </nav>
  );
}
import React from "react";
import { ChevronLeft, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The only piece of walkthrough furniture: a slim bar above the app that says
 * which prototype this is, which act the visitor is in, and how far along the
 * storyline they are. The act chips are controls — a visitor who lost the thread
 * can jump back to the start of any act.
 */
export default function DemoBar({
  prototype,
  step,
  index,
  total,
  acts = [],
  onBack,
  onRestart,
  onExit,
  onJump,
}) {
  const currentAct = step?.actIndex ?? 0;

  return (
    <div className="sticky top-0 z-50 flex h-10 items-center gap-2 bg-[#0b0b12] px-3 text-[11px] text-white/70 sm:px-4">
      <span className="flex h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#6f6fff]" />
      <span className="font-bold uppercase tracking-[0.14em] text-white/90">Demo</span>
      <span className="hidden text-white/25 sm:inline">/</span>
      <span className="hidden truncate font-medium text-white/80 sm:inline">{prototype?.label}</span>

      {acts.length > 0 && (
        <div className="ml-2 hidden items-center gap-1 lg:flex">
          {acts.map((act, i) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onJump?.(act.startIndex)}
              title={act.fullTitle}
              className={cn(
                "max-w-[7rem] truncate rounded-full px-2 py-0.5 text-[9.5px] font-semibold transition-colors",
                i === currentAct
                  ? "bg-[#6f6fff] text-white"
                  : i < currentAct
                  ? "bg-white/10 text-white/70 hover:bg-white/20"
                  : "bg-white/5 text-white/40 hover:bg-white/15 hover:text-white/70"
              )}
            >
              {i + 1}. {act.title}
            </button>
          ))}
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden tabular-nums text-white/55 sm:inline">
          {Math.min(index + 1, total)} / {total}
        </span>

        <button
          type="button"
          onClick={onBack}
          disabled={index === 0}
          title="Previous step"
          className="rounded p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRestart}
          title="Start this run again"
          className="rounded p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onExit}
          title="Leave the walkthrough"
          className="rounded p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
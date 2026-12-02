import React from "react";
import { ChevronLeft, RotateCcw, X } from "lucide-react";

/**
 * The only piece of walkthrough furniture: a slim bar above the app that says
 * which prototype this is, which beat or feature the current step belongs to,
 * and how far along the visitor is.
 */
export default function DemoBar({
  prototype,
  step,
  index,
  total,
  onBack,
  onRestart,
  onExit,
}) {
  const tag = step?.beat || step?.feature;

  return (
    <div className="sticky top-0 z-50 flex h-10 items-center gap-2 bg-[#0b0b12] px-3 text-[11px] text-white/70 sm:px-4">
      <span className="flex h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#6f6fff]" />
      <span className="font-bold uppercase tracking-[0.14em] text-white/90">Demo</span>
      <span className="hidden text-white/25 sm:inline">/</span>
      <span className="hidden truncate font-medium text-white/80 sm:inline">{prototype?.label}</span>

      {tag && (
        <>
          <span className="hidden text-white/25 md:inline">/</span>
          <span className="hidden truncate rounded-full bg-white/10 px-2 py-0.5 font-semibold text-white/85 md:inline">
            {tag}
          </span>
        </>
      )}

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden items-center gap-1 sm:flex">
          {Array.from({ length: total }).map((_, i) => (
            <span
              key={i}
              className={`h-1 w-4 rounded-full ${
                i < index ? "bg-[#6f6fff]" : i === index ? "bg-white/70" : "bg-white/20"
              }`}
            />
          ))}
        </div>
        <span className="tabular-nums text-white/55">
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
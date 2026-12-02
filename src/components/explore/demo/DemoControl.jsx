import React from "react";
import { cn } from "@/lib/utils";

/**
 * A control inside a simulated app screen.
 *
 * The one control the visitor is being asked to press is `active`: it carries a
 * lit ring and a "Next" tag, so the step is unmistakable even on a busy screen.
 * Everything else stays inert, and says so when pressed, rather than doing
 * nothing and leaving the visitor wondering.
 */
export default function DemoControl({
  id,
  activeAction,
  onAction,
  children,
  className,
  inertHint,
  onInert,
  tag = "Next",
}) {
  const active = id === activeAction;

  return (
    <button
      type="button"
      onClick={() => {
        if (active) onAction?.();
        else {
          inertHint?.();
          onInert?.(id);
        }
      }}
      aria-disabled={!active}
      className={cn(
        "relative transition-all",
        active ? "demo-target cursor-pointer" : "cursor-default",
        className
      )}
    >
      {children}
      {active && (
        <span className="demo-tag pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0202ff] px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.06em] text-white shadow">
          {tag}
        </span>
      )}
    </button>
  );
}
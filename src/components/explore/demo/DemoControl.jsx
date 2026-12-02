import React from "react";
import { cn } from "@/lib/utils";

/**
 * A control inside a simulated app screen.
 *
 * In the click-through mode the control the visitor is being asked to press is
 * `active` and carries the lit ring; everything else is inert, so a stray click
 * cannot take them somewhere the walkthrough has not built.
 */
export default function DemoControl({
  id,
  activeAction,
  onAction,
  children,
  className,
  inertHint,
}) {
  const active = id === activeAction;

  return (
    <button
      type="button"
      onClick={() => {
        if (active) onAction?.();
        else inertHint?.();
      }}
      aria-disabled={!active}
      className={cn(
        "transition-all",
        active ? "demo-target cursor-pointer" : "cursor-default",
        className
      )}
    >
      {children}
    </button>
  );
}
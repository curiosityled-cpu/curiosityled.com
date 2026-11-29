import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import LeadCard from "@/components/lead/ui/LeadCard";

/**
 * A titled band of a workspace page.
 *
 * With children it renders ONE card whose own header names the band — the way
 * every other Lead card is built, so a label is never left floating on the page
 * ground above the card that belongs to it. A card the children bring with them
 * flattens into that surface (see `.ld-card .ld-card` in index.css).
 *
 * Without children it is a section title above a group of separate cards, where
 * there is no single surface for the header to live in.
 *
 * Pass `collapsible` to let the reader fold the band's content away.
 */
export default function LeadSection({
  label,
  description,
  action,
  collapsible = false,
  defaultOpen = true,
  children,
  className,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const expanded = !collapsible || open;

  const toggle = collapsible && (
    <button
      type="button"
      onClick={() => setOpen((value) => !value)}
      aria-expanded={open}
      aria-label={open ? `Collapse ${label}` : `Expand ${label}`}
      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ld-muted)] transition-colors hover:bg-black/5 hover:text-[var(--ld-text)]"
    >
      <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} />
    </button>
  );

  // Header only: a section title above cards the caller renders itself.
  if (!children) {
    return (
      <section className={cn("flex items-end justify-between gap-3", className)}>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-text)]">
            {label}
          </p>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">{description}</p>
          )}
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          {action}
          {toggle}
        </div>
      </section>
    );
  }

  // One card, with its header inside it.
  return (
    <section className={className}>
      <LeadCard padded={false} className="overflow-hidden">
        <div className="border-b border-[var(--ld-border)] px-5 pb-3 pt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-text)]">
              {label}
            </p>
            <div className="flex flex-shrink-0 items-center gap-2">
              {action}
              {toggle}
            </div>
          </div>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">{description}</p>
          )}
        </div>
        {expanded && children}
      </LeadCard>
    </section>
  );
}
import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DevSection } from "@/components/development-home/DevSection";

const ARROW =
  "grid h-7 w-7 place-items-center rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

/**
 * One shelf of the Journey Home: a titled row that scrolls sideways, so journeys,
 * courses and experiences each read as their own collection rather than a list.
 */
export default function HomeRow({ title, subtitle, actions, children }) {
  const scroller = useRef(null);
  const nudge = (direction) =>
    scroller.current?.scrollBy({ left: direction * 340, behavior: "smooth" });

  return (
    <DevSection
      title={title}
      subtitle={subtitle}
      actions={
        <>
          {actions}
          <span className="hidden items-center gap-1 md:inline-flex">
            <button
              type="button"
              onClick={() => nudge(-1)}
              aria-label={`Scroll ${title} back`}
              className={ARROW}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              aria-label={`Scroll ${title} forward`}
              className={ARROW}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </span>
        </>
      }
    >
      <div
        ref={scroller}
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </DevSection>
  );
}
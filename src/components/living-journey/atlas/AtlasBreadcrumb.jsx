import React from "react";
import { ChevronRight, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Where the learner is, across scales: the theme, the system, the planet, the
 * district. Every segment but the last is a way back.
 */
export default function AtlasBreadcrumb({ segments = [], onRoot, className }) {
  return (
    <nav
      aria-label="Atlas location"
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted-foreground",
        className
      )}
    >
      {onRoot && (
        <button
          type="button"
          onClick={onRoot}
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Compass className="h-3 w-3" aria-hidden="true" /> Star system
        </button>
      )}
      {segments.map((segment, index) => {
        const last = index === segments.length - 1;
        return (
          <React.Fragment key={`${segment.label}-${index}`}>
            {(index > 0 || onRoot) && (
              <ChevronRight className="h-3 w-3 opacity-40" aria-hidden="true" />
            )}
            {segment.onClick && !last ? (
              <button
                type="button"
                onClick={segment.onClick}
                className="rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {segment.label}
              </button>
            ) : (
              <span className={cn("px-1 py-0.5", last && "text-foreground")} aria-current={last ? "page" : undefined}>
                {segment.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
import React from "react";
import { Eye, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/living-journey/MissionBadges";

/**
 * On the horizon — what the year still holds. A chapter here is not open yet, so
 * it states the source's own reason rather than inventing a rule, and offers the
 * read-only preview that is permitted.
 */
export default function TimefoldAhead({ rows, onPreviewChapter, onOpenChapter }) {
  if (!rows.length) return null;

  const lockedCount = rows.filter((row) => row.status === "locked").length;

  return (
    <section aria-labelledby="timefold-ahead" className="mx-auto max-w-[1200px] px-4 pt-9 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">On the horizon</p>
          <h2 id="timefold-ahead" className="mt-1 text-[19px] font-extrabold tracking-tight">
            What the year still holds
          </h2>
        </div>
        <p className="text-[11.5px] font-semibold text-muted-foreground">
          {rows.length} {rows.length === 1 ? "milestone" : "milestones"}
          {lockedCount > 0 && ` · ${lockedCount} not open yet`}
        </p>
      </div>

      <ol className="mt-4 space-y-2 border-l border-border pl-5">
        {rows.map((row) => {
          const locked = row.status === "locked";
          const empty = row.status === "empty";

          return (
            <li key={row.chapter.key} className="relative">
              <span
                aria-hidden
                className={cn(
                  "absolute -left-[1.25rem] top-5 h-3 w-3 -translate-x-1/2 rounded-full border-2",
                  locked && "border-muted-foreground/40 bg-background",
                  empty && "border-amber-400 bg-amber-50",
                  !locked && !empty && "border-[#0202ff] bg-background"
                )}
              />

              <div className="rounded-2xl border border-border bg-card/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                        {row.chapter.range}
                      </p>
                      <StatusBadge status={row.status} />
                    </div>
                    <h3 className="mt-1 text-[15.5px] font-extrabold tracking-tight">{row.chapter.label}</h3>
                    <p className="mt-1 max-w-[56ch] text-[12.5px] leading-relaxed text-muted-foreground">
                      {row.chapter.objective}
                    </p>
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold leading-snug text-muted-foreground">
                      <Lock className="mt-px h-3 w-3 shrink-0" aria-hidden />
                      {empty
                        ? "No activities are configured in this milestone."
                        : row.gateReason || "This chapter is not open yet."}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 shrink-0 gap-1.5 text-xs"
                    onClick={() =>
                      locked ? onPreviewChapter(row.chapter.key) : onOpenChapter(row.chapter.key)
                    }
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {locked ? "Read-only preview" : "Open chapter"}
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
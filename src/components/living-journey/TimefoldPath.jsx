import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Eye, PlayCircle } from "lucide-react";
import { chapterProgress } from "@/lib/livingJourney/chapterState";
import { cn } from "@/lib/utils";

const STATE_COPY = {
  done: { label: "Review", Icon: Check, tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  current: { label: "Continue", Icon: PlayCircle, tone: "border-[#0202ff]/30 bg-[#0202ff]/10 text-[#0202ff]" },
  future: { label: "Preview", Icon: Eye, tone: "border-[var(--pf-border)] bg-[var(--pf-panel)] text-[var(--pf-muted)]" },
};

/**
 * The Timefold: the journey's chapters as one continuous path. A finished
 * chapter opens as a review, the chapter in play opens to work in, and later
 * chapters open only as a look ahead — the path never implies access.
 */
export default function TimefoldPath({ journeyKey, chapters = [] }) {
  return (
    <ol className="relative space-y-3 pl-7">
      <span
        aria-hidden="true"
        className="absolute bottom-4 left-[11px] top-4 w-0.5 rounded-full bg-[var(--pf-soft-border)]"
      />

      {chapters.map((chapter) => {
        const copy = STATE_COPY[chapter.state] || STATE_COPY.future;
        const progress = chapterProgress(chapter);
        const isNow = chapter.state === "current";

        return (
          <li key={chapter.key} className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute -left-7 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-[var(--pf-surface)]",
                chapter.state === "done"
                  ? "border-emerald-500 text-emerald-600"
                  : isNow
                    ? "border-[#0202ff] text-[#0202ff]"
                    : "border-[var(--pf-border)] text-[var(--pf-muted)]"
              )}
            >
              {chapter.state === "done" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>

            <Link
              to={`/journey-preview/${journeyKey}/${chapter.key}`}
              className={cn(
                "block rounded-2xl border p-4 transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]",
                isNow
                  ? "border-[#0202ff]/35 bg-[var(--pf-surface)] shadow-sm"
                  : "border-[var(--pf-soft-border)] bg-[var(--pf-surface)] hover:border-[var(--pf-border)]"
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--pf-muted)]">
                  {chapter.range}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold",
                    copy.tone
                  )}
                >
                  <copy.Icon className="h-2.5 w-2.5" aria-hidden="true" />
                  {copy.label}
                </span>
                {isNow && (
                  <span className="rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    You are here
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 text-[15px] font-extrabold tracking-tight text-[var(--pf-text)]">
                {chapter.label}
              </h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pf-muted)]">{chapter.summary}</p>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      chapter.state === "done" ? "bg-emerald-500" : "bg-[#0202ff]"
                    )}
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-bold tabular-nums text-[var(--pf-muted)]">
                  {progress.done}/{progress.total}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--pf-muted)]" aria-hidden="true" />
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
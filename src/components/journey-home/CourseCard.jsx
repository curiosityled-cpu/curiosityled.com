import React from "react";
import { AlertTriangle, BookOpen, Check, Clock, GraduationCap, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { DUE_TONE_CLASSES, KIND_META, dueMeta } from "@/lib/learning";

const ICON = { course: GraduationCap, resource: BookOpen, module: MessageSquare };

const TINT = {
  course: "border-[#0202ff]/20 bg-[#0202ff]/5 text-[#0202ff]",
  resource: "border-sky-200 bg-sky-50 text-sky-700",
  module: "border-violet-200 bg-violet-50 text-violet-700",
};

const BAR = {
  course: "bg-[#0202ff]",
  resource: "bg-sky-500",
  module: "bg-violet-500",
};

/** One course, resource or conversation in the Journey Home shelf. */
export default function CourseCard({ item, onOpen, onMarkComplete, busy }) {
  const meta = KIND_META[item.kind] || KIND_META.resource;
  const Icon = ICON[item.kind] || BookOpen;
  const due = dueMeta(item.due_date);
  const complete = item.status === "completed";
  const percent = Math.min(100, Math.round(item.percent || (complete ? 100 : 0)));
  const cta = complete ? "Review" : item.status === "in_progress" ? meta.cta : meta.ctaNew;

  return (
    <div className="flex w-[268px] shrink-0 snap-start flex-col rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)] transition-colors hover:border-[var(--pf-soft-border)]">
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            TINT[item.kind] || TINT.resource
          )}
        >
          <Icon className="h-3 w-3" />
          {meta.label}
        </span>
        {due && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px]",
              DUE_TONE_CLASSES[due.tone]
            )}
          >
            {due.tone === "danger" ? (
              <AlertTriangle className="h-2.5 w-2.5" />
            ) : (
              <Clock className="h-2.5 w-2.5" />
            )}
            {due.label}
          </span>
        )}
      </div>

      <button type="button" onClick={() => onOpen(item)} className="mt-2.5 text-left">
        <p className="line-clamp-2 text-[14px] font-bold leading-snug text-[var(--pf-text)]">
          {item.title}
        </p>
        {item.meta && (
          <p className="mt-1 line-clamp-1 text-[11px] text-[var(--pf-muted)]">{item.meta}</p>
        )}
      </button>

      <div className="mt-auto pt-3">
        <div className="flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
            <span
              className={cn(
                "block h-full rounded-full",
                complete ? "bg-emerald-500" : BAR[item.kind] || BAR.resource
              )}
              style={{ width: `${percent}%` }}
            />
          </span>
          <span className="text-[10px] font-bold tabular-nums text-[var(--pf-muted)]">
            {percent}%
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-1">
          {item.kind === "resource" && !complete && onMarkComplete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onMarkComplete(item)}
              aria-label={`Mark ${item.title} complete`}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--pf-border)] px-2 py-1 text-[10px] font-semibold text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)] disabled:opacity-50"
            >
              <Check className="h-3 w-3" /> Done
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="rounded-full px-2.5 py-1 text-[11px] font-bold text-[var(--pf-accent)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            {cta}
          </button>
        </div>
      </div>
    </div>
  );
}
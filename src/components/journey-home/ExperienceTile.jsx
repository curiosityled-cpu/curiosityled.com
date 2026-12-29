import React from "react";
import { CalendarDays, Pencil, Star, Trash2 } from "lucide-react";
import { EXP_TYPE_LABELS } from "@/components/development/ExperienceCard";
import ExperienceAdoptionPanel from "@/components/development/ExperienceAdoptionPanel";

const STATUS_TONE = {
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  active: "bg-blue-50 text-blue-700 border-blue-200",
  paused: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-[var(--pf-soft)] text-[var(--pf-muted)] border-[var(--pf-border)]",
  planned: "bg-violet-50 text-violet-700 border-violet-200",
};

/** One experience in the Journey Home shelf, with its edit, delete and adoption in place. */
export default function ExperienceTile({ exp, onEdit, onDelete, onAdopt }) {
  const tone = STATUS_TONE[exp.status] || "bg-[var(--pf-soft)] text-[var(--pf-muted)] border-[var(--pf-border)]";
  const hasAdoptions =
    (exp.captured_goals?.length || 0) > 0 || (exp.recommended_learning?.length || 0) > 0;

  return (
    <div className="flex w-[288px] shrink-0 snap-start flex-col rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4 shadow-[0_4px_12px_rgba(23,40,50,0.06)] transition-colors hover:border-[var(--pf-soft-border)]">
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-xl border border-[#E1A45E]/35 bg-[#E1A45E]/10 text-[#B4762E] dark:text-[#E1A45E]">
          <Star className="h-4 w-4" />
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onEdit(exp)}
            aria-label={`Edit ${exp.title}`}
            title="Edit experience"
            className="rounded-md p-1.5 text-[var(--pf-muted)] transition-colors hover:bg-[var(--pf-soft)] hover:text-[var(--pf-text)]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(exp)}
            aria-label={`Delete ${exp.title}`}
            title="Delete experience"
            className="rounded-md p-1.5 text-[var(--pf-muted)] transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-2.5 line-clamp-2 text-[14px] font-bold leading-snug text-[var(--pf-text)]">
        {exp.title}
      </p>

      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--pf-muted)]">
        <span className={`rounded-full border px-1.5 py-0.5 font-medium capitalize ${tone}`}>
          {exp.status}
        </span>
        {exp.type && <span>{EXP_TYPE_LABELS[exp.type] || exp.type}</span>}
      </div>

      {exp.provider_or_sponsor && (
        <p className="mt-1.5 line-clamp-1 text-[11px] text-[var(--pf-muted)]">
          {exp.provider_or_sponsor}
        </p>
      )}

      {exp.start_date && (
        <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--pf-muted)]">
          <CalendarDays className="h-3 w-3" />
          {new Date(exp.start_date).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </p>
      )}

      {hasAdoptions && (
        <div className="mt-2.5">
          <ExperienceAdoptionPanel exp={exp} onAdopted={onAdopt} />
        </div>
      )}
    </div>
  );
}
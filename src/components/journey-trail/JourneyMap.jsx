import React from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Lock,
  MessagesSquare,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { groupStepsBySection, stepIsDone } from "@/lib/journeyProgress";

/** Each kind of step keeps its own colour and icon, so a path reads by shape. */
export const STEP_STYLE = {
  resource: {
    label: "Learn",
    icon: BookOpen,
    dot: "bg-sky-500",
    ring: "border-sky-300",
    soft: "border-sky-200 bg-sky-50 text-sky-700",
  },
  course: {
    label: "Course",
    icon: GraduationCap,
    dot: "bg-indigo-500",
    ring: "border-indigo-300",
    soft: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  module: {
    label: "Conversation",
    icon: MessagesSquare,
    dot: "bg-violet-500",
    ring: "border-violet-300",
    soft: "border-violet-200 bg-violet-50 text-violet-700",
  },
  signal: {
    label: "Reflect",
    icon: ClipboardCheck,
    dot: "bg-amber-500",
    ring: "border-amber-300",
    soft: "border-amber-200 bg-amber-50 text-amber-700",
  },
  experience: {
    label: "Experience",
    icon: Sparkles,
    dot: "bg-emerald-500",
    ring: "border-emerald-300",
    soft: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

const stepStyle = (kind) => STEP_STYLE[kind] || STEP_STYLE.resource;

/**
 * The journey as a place rather than a list: a winding path of medallions, grouped
 * under its milestones, where each stop is recognisable before it is read.
 */
export default function JourneyMap({
  steps,
  sections,
  progressMap,
  lockedKeys,
  nextKey,
  onSelect,
}) {
  const groups = groupStepsBySection(steps, sections);
  let position = 0;

  return (
    <div className="space-y-8">
      {groups.map((group, groupIndex) => {
        const numbered = group.steps.map((step) => ({ step, index: (position += 1) }));
        const done = group.steps.filter((step) => stepIsDone(step, progressMap)).length;
        const groupPercent = group.steps.length
          ? Math.round((done / group.steps.length) * 100)
          : 0;

        return (
          <section key={group.section?.key || `path-${groupIndex}`}>
            {group.section && (
              <div className="mb-4 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="text-[15px] font-extrabold tracking-tight text-[var(--pf-text)]">
                    {group.section.label}
                  </h3>
                  {group.section.range && (
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
                      {group.section.range}
                    </span>
                  )}
                </div>
                {group.section.summary && (
                  <p className="mt-1 max-w-2xl text-[12px] leading-[1.5] text-[var(--pf-muted)]">
                    {group.section.summary}
                  </p>
                )}
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        groupPercent === 100 ? "bg-emerald-500" : "bg-[var(--pf-accent)]"
                      )}
                      style={{ width: `${groupPercent}%` }}
                    />
                  </span>
                  <span className="text-[10px] font-bold tabular-nums text-[var(--pf-muted)]">
                    {done}/{group.steps.length}
                  </span>
                </div>
              </div>
            )}

            <ol className="relative">
              <span
                aria-hidden
                className="absolute bottom-6 left-[21px] top-6 w-[2px] bg-[var(--pf-dash)] md:left-1/2 md:-translate-x-1/2"
              />

              {numbered.map(({ step, index }) => {
                const style = stepStyle(step.kind);
                const Icon = style.icon;
                const done = stepIsDone(step, progressMap);
                const locked = lockedKeys?.has(step.key);
                const isNext = !done && !locked && step.key === nextKey;
                const leftSide = index % 2 === 0;

                return (
                  <li
                    key={step.key}
                    className="relative grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3 pb-3 last:pb-0 md:grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] md:gap-5"
                  >
                    <button
                      type="button"
                      onClick={() => !locked && onSelect?.(step)}
                      disabled={locked}
                      aria-label={`Step ${index}: ${step.title}${done ? " — complete" : ""}`}
                      className={cn(
                        "relative z-10 grid h-11 w-11 place-items-center rounded-full border-2 transition-transform md:col-start-2 md:row-start-1 md:h-12 md:w-12",
                        done
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : locked
                          ? "border-dashed border-[var(--pf-soft-border)] bg-[var(--pf-soft)] text-[var(--pf-muted)]"
                          : isNext
                          ? "border-[#0202ff] bg-[#0202ff] text-white shadow-[0_0_0_5px_rgba(2,2,255,0.12)]"
                          : cn("bg-[var(--pf-surface)] text-[var(--pf-text)]", style.ring),
                        !locked && "hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : locked ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                      <span
                        className={cn(
                          "absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] text-[10px] font-bold tabular-nums",
                          done ? "text-emerald-600" : "text-[var(--pf-muted)]"
                        )}
                      >
                        {index}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => !locked && onSelect?.(step)}
                      disabled={locked}
                      className={cn(
                        "group min-w-0 rounded-2xl border bg-[var(--pf-surface)] p-3.5 text-left transition-all md:row-start-1",
                        leftSide
                          ? "md:col-start-1 md:justify-self-end"
                          : "md:col-start-3",
                        locked
                          ? "border-dashed border-[var(--pf-soft-border)] opacity-70"
                          : isNext
                          ? "border-[#0202ff]/35 shadow-[0_6px_18px_rgba(2,2,255,0.10)]"
                          : "border-[var(--pf-border)] hover:border-[var(--pf-soft-border)] hover:shadow-[0_6px_18px_rgba(23,40,50,0.08)]"
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            style.soft
                          )}
                        >
                          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                          {style.label}
                        </span>
                        {step.optional && (
                          <span className="rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-1.5 py-0.5 text-[10px] text-[var(--pf-muted)]">
                            Optional
                          </span>
                        )}
                        {isNext && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            <PlayCircle className="h-2.5 w-2.5" /> Up next
                          </span>
                        )}
                        {done && (
                          <span className="text-[10px] font-semibold text-emerald-600">Done</span>
                        )}
                      </span>

                      <span
                        className={cn(
                          "mt-1 block text-[14px] font-bold leading-snug",
                          done ? "text-[var(--pf-muted)] line-through" : "text-[var(--pf-text)]"
                        )}
                      >
                        {step.title}
                      </span>

                      <span className="mt-0.5 block truncate text-[11px] capitalize text-[var(--pf-muted)]">
                        {locked ? "Complete the earlier steps to unlock" : step.subtitle || style.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
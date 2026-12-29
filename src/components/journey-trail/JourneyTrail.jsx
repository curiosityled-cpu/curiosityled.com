import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardCheck,
  GraduationCap,
  Lock,
  MessagesSquare,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import JourneyStepPanel from "@/components/journey-trail/JourneyStepPanel";
import { stepIsDone } from "@/lib/journeyProgress";
import { cn } from "@/lib/utils";

const KIND_LABEL = {
  resource: "Learn",
  course: "Course",
  module: "Conversation",
  signal: "Reflect",
  experience: "Experience",
};

const KIND_ICON = {
  course: GraduationCap,
  module: MessagesSquare,
  signal: ClipboardCheck,
  experience: Sparkles,
};

const stepMeta = (step, resource) => {
  const parts = [KIND_LABEL[step.kind] || "Step"];
  if (step.kind === "resource") {
    if (resource?.type) parts.push(String(resource.type).replace(/_/g, " "));
    if (resource?.provider) parts.push(resource.provider);
    if (resource?.duration_string) parts.push(resource.duration_string);
  }
  if (step.kind === "signal" && step.subtitle) parts.push(String(step.subtitle).replace(/_/g, " "));
  if (step.kind === "experience") {
    if (step.subtitle) parts.push(String(step.subtitle).replace(/_/g, " "));
    if (step.entry?.support_level === "linked") parts.push("Employer-owned");
  }
  if (step.kind === "course" && step.entry?.provider) parts.push(step.entry.provider);
  return parts.filter(Boolean).join(" · ");
};

/**
 * The trail: one continuous path, steps in the order the journey was authored.
 * When the journey carries milestone sections (first week, day 30, day 60 …) the
 * path is grouped under them, so a year reads as stages rather than as one list.
 * A step opens in place, so reading and watching never leave the path.
 */
export default function JourneyTrail({
  steps,
  sections,
  progressMap,
  lockedKeys,
  nextKey,
  resources,
  busyKey,
  onToggle,
  onStartSignal,
}) {
  const [openKey, setOpenKey] = useState(nextKey || null);

  // Group the ordered steps under their milestone sections. A step the sections do
  // not name still appears, after them, so nothing authored is ever hidden.
  const groups = useMemo(() => {
    const build = (list, section) => ({ section, steps: list });
    if (!Array.isArray(sections) || !sections.length) {
      return [build(steps, null)];
    }

    const byKey = new Map(steps.map((step) => [step.key, step]));
    const claimed = new Set();
    const grouped = [];

    sections.forEach((section, index) => {
      const list = (section.step_keys || []).map((key) => byKey.get(key)).filter(Boolean);
      list.forEach((step) => claimed.add(step.key));
      if (list.length) {
        grouped.push(build(list, { ...section, key: section.key || `section-${index}` }));
      }
    });

    const rest = steps.filter((step) => !claimed.has(step.key));
    if (rest.length) grouped.push(build(rest, null));
    return grouped;
  }, [steps, sections]);

  // Numbering runs across the whole path, not within each section.
  let position = 0;
  const numbered = groups.map((group) => ({
    ...group,
    steps: group.steps.map((step) => ({ step, index: (position += 1) })),
  }));

  const renderStep = ({ step, index }, isLast) => {
    const resource = step.id ? resources[step.id] : null;
    const done = stepIsDone(step, progressMap);
    const locked = lockedKeys.has(step.key);
    const isNext = !done && !locked && step.key === nextKey;
    const busy = busyKey === step.key;
    const open = openKey === step.key;
    const Icon = KIND_ICON[step.kind];

    return (
      <li key={step.key} className="relative pl-11 sm:pl-14">
        {!isLast && (
          <span
            aria-hidden
            className="absolute left-[15px] top-9 bottom-[-12px] w-px bg-[var(--pf-dash)] sm:left-[19px]"
          />
        )}

        <span
          className={cn(
            "absolute left-0 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold sm:h-10 sm:w-10",
            done
              ? "bg-emerald-500 text-white"
              : locked
              ? "border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] text-[var(--pf-muted)]"
              : isNext
              ? "bg-[#0202ff] text-white shadow-[0_0_0_4px_rgba(2,2,255,0.12)]"
              : "border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] text-[var(--pf-muted)]"
          )}
        >
          {done ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : locked ? (
            <Lock className="h-3.5 w-3.5" />
          ) : (
            index
          )}
        </span>

        <div
          className={cn(
            "overflow-hidden rounded-2xl border bg-[var(--pf-surface)] transition-colors",
            open
              ? "border-[#0202ff]/35 shadow-sm"
              : isNext
              ? "border-[#0202ff]/25"
              : "border-[var(--pf-soft-border)]",
            locked && "border-dashed opacity-70"
          )}
        >
          <button
            type="button"
            disabled={locked}
            onClick={() => setOpenKey(open ? null : step.key)}
            aria-expanded={open}
            className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--pf-soft)] disabled:cursor-not-allowed sm:px-4"
          >
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--pf-muted)]">
                  {Icon && <Icon className="h-3 w-3" />}
                  {KIND_LABEL[step.kind] || "Step"}
                </span>
                {step.optional && (
                  <span className="rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-1.5 py-0.5 text-[10px] text-[var(--pf-muted)]">
                    Optional
                  </span>
                )}
                {isNext && (
                  <span className="rounded-full bg-[#0202ff] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Up next
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "mt-0.5 block truncate text-sm font-semibold",
                  done ? "text-[var(--pf-muted)] line-through" : "text-[var(--pf-text)]"
                )}
              >
                {step.title}
              </span>
              <span className="mt-0.5 block truncate text-[11px] capitalize text-[var(--pf-muted)]">
                {locked ? "Complete the earlier steps to unlock" : stepMeta(step, resource)}
              </span>
            </span>

            <span className="flex flex-shrink-0 items-center gap-1.5 text-[var(--pf-muted)]">
              {isNext && <PlayCircle className="h-4 w-4 text-[#0202ff]" />}
              {!locked && !open && <Circle className="h-1.5 w-1.5 fill-current" />}
              <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            </span>
          </button>

          {open && !locked && (
            <div className="px-3.5 pb-3.5 sm:px-4">
              <JourneyStepPanel
                step={step}
                resource={resource}
                done={done}
                busy={busy}
                onToggle={onToggle}
                onStartSignal={onStartSignal}
              />
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-7">
      {numbered.map((group) => (
        <section key={group.section?.key || "path"}>
          {group.section && (
            <div className="mb-3 pl-11 sm:pl-14">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3 className="text-sm font-extrabold tracking-tight text-[var(--pf-text)]">
                  {group.section.label}
                </h3>
                {group.section.range && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--pf-muted)]">
                    {group.section.range}
                  </span>
                )}
              </div>
              {group.section.summary && (
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--pf-muted)]">
                  {group.section.summary}
                </p>
              )}
            </div>
          )}

          <ol className="relative space-y-3">
            {group.steps.map((entry, index) =>
              renderStep(entry, index === group.steps.length - 1)
            )}
          </ol>
        </section>
      ))}
    </div>
  );
}
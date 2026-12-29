import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import LessonVideoPlayer from "@/components/learning/course/LessonVideoPlayer";
import InlineDocument from "@/components/journey-trail/InlineDocument";
import ReadingBody from "@/components/learning/ReadingBody";
import { getResourceFileUri, getResourceMediaKind } from "@/lib/resourceFile";
import { getResourceVideoEmbed } from "@/lib/videoEmbed";

const BUTTON =
  "inline-flex items-center gap-2 rounded-xl bg-[#0202ff] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0101dd] disabled:opacity-60";
const QUIET_BUTTON =
  "inline-flex items-center gap-2 rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3 py-2 text-xs font-medium text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft-hover)]";

/**
 * One step, opened in place. Reading, watching, courses and conversations all open
 * from here so the learner never loses their place in the path, and every step —
 * including the ones that happen away from Curiosity Led — has one way to close it.
 */
export default function JourneyStepPanel({
  step,
  resource,
  done,
  busy,
  journeyId,
  onToggle,
  onStartSignal,
}) {
  const fileUri = getResourceFileUri(resource);
  const kind = getResourceMediaKind(resource);
  const playsVideoFile = kind === "video" && !!fileUri;
  const embedUrl = playsVideoFile ? null : getResourceVideoEmbed(resource);
  const external = !!resource?.url && !resource?.content && !playsVideoFile && !embedUrl;

  const experience = step.entry || {};
  const employerOwned = experience.support_level === "linked";

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] p-3 sm:p-4">
      {step.kind === "resource" && (
        <div className="space-y-3">
          {resource?.content ? (
            <ReadingBody content={resource.content} className="text-[var(--pf-text)]" />
          ) : (
            resource?.description && (
              <p className="text-sm leading-relaxed text-[var(--pf-text)]">{resource.description}</p>
            )
          )}

          {playsVideoFile ? (
            <LessonVideoPlayer
              resource={resource}
              embedUrl={null}
              title={step.title}
              onEnded={() => !done && onToggle?.(step)}
            />
          ) : embedUrl ? (
            <LessonVideoPlayer
              resource={resource}
              embedUrl={embedUrl}
              title={step.title}
              onEnded={() => !done && onToggle?.(step)}
            />
          ) : kind === "document" ? (
            <InlineDocument resource={resource} />
          ) : resource?.url ? (
            <a
              href={resource.url}
              target="_blank"
              rel="noreferrer"
              className={QUIET_BUTTON}
            >
              Open this resource
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <p className="text-xs text-[var(--pf-muted)]">
              This step has no material attached yet. Ask your program team to add it.
            </p>
          )}

          {external && (
            <p className="text-[11px] text-[var(--pf-muted)]">
              {[resource?.provider, resource?.duration_string].filter(Boolean).join(" · ")}
              {resource?.provider || resource?.duration_string ? " · " : ""}
              Opens outside Curiosity Led. Come back and mark the step done when you are through it.
            </p>
          )}
        </div>
      )}

      {step.kind === "course" && (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--pf-text)]">
            {step.entry?.description ||
              "A short Curiosity Led course. Work through the lessons at your own pace — your place is kept."}
          </p>
          <p className="text-[11px] text-[var(--pf-muted)]">
            Runs inside Curiosity Led. Lesson completion is recorded as you go.
          </p>
          <Link to={`/course/${step.id}`} className={BUTTON}>
            Open the course
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {step.kind === "module" && (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--pf-text)]">
            {step.entry?.description ||
              "A guided conversation with Atreus. You talk through a real situation from your first week and leave with something to try."}
          </p>
          <p className="text-[11px] text-[var(--pf-muted)]">
            Runs inside Curiosity Led, in the Atreus panel.
          </p>
          <Link
            to={`/ConversationalModule?moduleId=${step.id}${journeyId ? `&journeyId=${journeyId}` : ""}`}
            className={BUTTON}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Start the conversation
          </Link>
        </div>
      )}

      {step.kind === "signal" && (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--pf-text)]">
            {step.subtitle
              ? `A short ${String(step.subtitle).replace(/_/g, " ")} to check what has landed. It is scored, and the result is yours to use.`
              : "A short activity to check what has landed."}
          </p>
          <button type="button" onClick={() => onStartSignal?.(step)} className={BUTTON}>
            <MessageSquare className="h-3.5 w-3.5" />
            Start the activity
          </button>
        </div>
      )}

      {step.kind === "experience" && (
        <div className="space-y-3">
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--pf-text)]">
            {experience.description || "An experience that runs alongside your learning."}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--pf-muted)]">
            {experience.provider_or_sponsor && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" />
                {experience.provider_or_sponsor}
              </span>
            )}
            {experience.start_date && <span>Starts {experience.start_date}</span>}
            {experience.end_date && <span>Ends {experience.end_date}</span>}
          </div>

          <p className="flex items-start gap-1.5 rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--pf-muted)]">
            <ShieldCheck className="mt-0.5 h-3 w-3 flex-shrink-0" />
            {employerOwned
              ? "Employer-owned. Curiosity Led links it, reminds you and records your confirmation — it does not perform or verify the task itself."
              : "Curiosity Led carries this step. Marking it done records your own confirmation that it happened."}
          </p>
        </div>
      )}

      {/* One way to close every step, whatever kind it is. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--pf-soft-border)] pt-3">
        {done ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              Step complete
            </span>
            <button
              type="button"
              onClick={() => onToggle?.(step)}
              disabled={busy}
              className="text-xs text-[var(--pf-muted)] underline-offset-2 hover:underline disabled:opacity-60"
            >
              Mark as not started
            </button>
          </>
        ) : (
          <button type="button" onClick={() => onToggle?.(step)} disabled={busy} className={BUTTON}>
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Mark this step done
          </button>
        )}
      </div>
    </div>
  );
}
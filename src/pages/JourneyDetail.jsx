import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  Layers,
  Map as MapIcon,
  List,
  Loader2,
  PlayCircle,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useAtreusChat } from "@/components/ai/AtreusContext";
import { dueMeta, DUE_TONE_CLASSES } from "@/lib/learning";
import {
  journeySteps,
  progressByContentId,
  journeyStepPatch,
  stepProgressKey,
  stepIsDone,
  COUNTED_STEP_KINDS,
} from "@/lib/journeyProgress";
import { journeyMissions } from "@/lib/journeyMissions";
import JourneyTrail from "@/components/journey-trail/JourneyTrail";
import JourneySidePanel from "@/components/journey-trail/JourneySidePanel";
import JourneyStepSheet from "@/components/journey-trail/JourneyStepSheet";
import JourneyFinish from "@/components/journey-trail/JourneyFinish";
import JourneyLevelMap from "@/components/journey-trail/JourneyLevelMap";
import JourneyLevelPage from "@/components/journey-trail/JourneyLevelPage";
import { buildLevels, levelOfStep } from "@/lib/journeyLevels";
import { cn } from "@/lib/utils";

const RECORD_ID = /^[0-9a-f]{24}$/i;

const VIEW_BUTTON =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

/**
 * One journey, as a place: a visual path of recognisable stops, a context column
 * that says what is next and what it earns, and every step opening as a focused
 * activity without losing the learner's place.
 */
export default function JourneyDetail() {
  const { journeyId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openWithContext } = useAtreusChat();
  const email = user?.email || user?.data?.email;

  const [journey, setJourney] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [startRule, setStartRule] = useState(null);
  const [resources, setResources] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [view, setView] = useState("map");
  const [openKey, setOpenKey] = useState(null);
  const [lastVisited, setLastVisited] = useState(null);
  // null means the map; a level key means the learner is standing in that level.
  const [activeLevelKey, setActiveLevelKey] = useState(null);
  const pathRef = useRef(null);

  // The learner's place is remembered on their own device, so coming back to a
  // journey says where they left off without storing anything about them here.
  const lastKey = journeyId ? `journey:last:${journeyId}` : null;

  useEffect(() => {
    if (!lastKey) return;
    try {
      setLastVisited(window.localStorage.getItem(lastKey));
    } catch {
      setLastVisited(null);
    }
  }, [lastKey]);

  const load = useCallback(async () => {
    if (!journeyId || !email) return;
    setLoading(true);
    try {
      const rows = await base44.entities.Journey.filter({ id: journeyId });
      const found = rows?.[0] || null;
      setJourney(found);
      if (!found) return;

      const resourceIds = [
        ...new Set(journeySteps(found).filter((step) => step.kind === "resource").map((step) => step.id)),
      ].filter((id) => typeof id === "string" && RECORD_ID.test(id));

      const [enrollmentRows, resourceRows, ruleRows] = await Promise.all([
        base44.entities.JourneyEnrollment
          .filter({ journey_id: journeyId, user_email: email })
          .catch(() => []),
        resourceIds.length
          ? base44.entities.LearningResource.filter({ id: { $in: resourceIds } }).catch(() => [])
          : Promise.resolve([]),
        base44.entities.JourneyStartRule.filter({ journey_id: journeyId }).catch(() => []),
      ]);

      setEnrollment(enrollmentRows?.[0] || null);
      setStartRule(ruleRows?.[0] || null);
      setResources(
        Object.fromEntries((Array.isArray(resourceRows) ? resourceRows : []).map((row) => [row.id, row]))
      );
    } catch (error) {
      console.error("Journey load error:", error);
      toast.error("Could not load this journey");
    } finally {
      setLoading(false);
    }
  }, [journeyId, email]);

  useEffect(() => {
    load();
  }, [load]);

  const steps = useMemo(() => (journey ? journeySteps(journey) : []), [journey]);
  const progressMap = useMemo(
    () => progressByContentId(enrollment?.content_progress),
    [enrollment]
  );
  const due = dueMeta(enrollment?.due_date || journey?.target_date);

  // A hire-date journey opens from the person's start date, so the first week
  // begins by itself — nothing waits for an administrator to press send.
  const hireDate = user?.start_date || user?.data?.start_date || null;
  const opensOn = useMemo(() => {
    if (startRule?.mode !== "on_hire_date" || !hireDate) return null;
    const date = new Date(`${hireDate}T00:00:00`);
    if (Number.isNaN(date.getTime())) return null;
    date.setDate(date.getDate() + (Number(startRule.offset_days) || 0));
    return date;
  }, [startRule, hireDate]);
  const notOpenYet = !!opensOn && opensOn.getTime() > Date.now();

  // One rule for the whole path: the required learning steps. Optional steps and
  // the experiences that run alongside are never counted against completion.
  const requiredSteps = useMemo(
    () => steps.filter((step) => COUNTED_STEP_KINDS.includes(step.kind) && !step.optional),
    [steps]
  );
  const doneRequired = requiredSteps.filter((step) => stepIsDone(step, progressMap)).length;
  const percent = requiredSteps.length
    ? Math.round((doneRequired / requiredSteps.length) * 100)
    : 0;
  const isComplete = requiredSteps.length > 0 && doneRequired === requiredSteps.length;

  // A sequential learning path holds back a step until the ones before it are done.
  const lockedKeys = useMemo(() => {
    if (journey?.type !== "learning_path") return new Set();
    const locked = new Set();
    let blocked = false;
    steps.forEach((step) => {
      if (blocked && step.sequential) locked.add(step.key);
      if (step.sequential && !stepIsDone(step, progressMap)) blocked = true;
    });
    return locked;
  }, [journey, steps, progressMap]);

  // The next step the learner can open: the first in trail order that is neither
  // locked nor done. Courses, conversations and experiences close the same way a
  // learning resource does, so the path always has a real next step.
  const nextStep = useMemo(
    () => steps.find((step) => !lockedKeys.has(step.key) && !stepIsDone(step, progressMap)) || null,
    [steps, lockedKeys, progressMap]
  );

  // The step they were last inside, unless it is the same one already offered as
  // the next move — then the cue would only repeat itself.
  const resumeStep = useMemo(() => {
    if (!lastVisited) return null;
    const step = steps.find((entry) => entry.key === lastVisited);
    if (!step) return null;
    if (nextStep && step.key === nextStep.key) return null;
    return step;
  }, [lastVisited, steps, nextStep]);

  const missions = useMemo(
    () =>
      journey
        ? journeyMissions({
            journey,
            steps,
            progressMap,
            contentProgress: enrollment?.content_progress || [],
            nextStep,
          })
        : [],
    [journey, steps, progressMap, enrollment, nextStep]
  );

  // The same journey, read as levels: one milestone at a time, so the path never
  // shows every step at once and each milestone has its own ground to stand on.
  const levels = useMemo(
    () =>
      buildLevels({
        steps,
        sections: journey?.sections,
        progressMap,
        lockedKeys,
        nextKey: nextStep?.key || null,
      }),
    [steps, journey, progressMap, lockedKeys, nextStep]
  );

  const activeLevelIndex = levels.findIndex((level) => level.key === activeLevelKey);
  const activeLevel = activeLevelIndex >= 0 ? levels[activeLevelIndex] : null;
  const prevLevel = activeLevelIndex > 0 ? levels[activeLevelIndex - 1] : null;
  const nextLevel =
    activeLevelIndex >= 0 && activeLevelIndex < levels.length - 1
      ? levels[activeLevelIndex + 1]
      : null;

  // Opening a step from anywhere — the map, a resume cue, the next-action button —
  // stands the learner in the level that step belongs to.
  const openStepAt = useCallback(
    (key) => {
      setOpenKey(key);
      setLastVisited(key);
      const level = levelOfStep(levels, key);
      if (level) setActiveLevelKey(level.key);
      try {
        if (lastKey) window.localStorage.setItem(lastKey, key);
      } catch {
        /* private mode — the cue is a convenience, never a record */
      }
    },
    [lastKey, levels]
  );

  // Entering a level starts at its beginning rather than wherever the previous
  // level left the page scrolled to.
  useEffect(() => {
    if (!activeLevelKey || !pathRef.current) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const top = pathRef.current.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }, [activeLevelKey]);

  const openStep = useMemo(
    () => steps.find((step) => step.key === openKey) || null,
    [steps, openKey]
  );

  const toggleStep = async (step) => {
    const key = stepProgressKey(step);
    if (!key) return;
    const nowComplete = progressMap[key] !== "completed";
    const patch = journeyStepPatch(journey, enrollment, step, nowComplete);

    setBusyKey(step.key);
    try {
      const saved = enrollment?.id
        ? await base44.entities.JourneyEnrollment.update(enrollment.id, patch)
        : await base44.entities.JourneyEnrollment.create({
            journey_id: journey.id,
            user_email: email,
            enrolled_date: new Date().toISOString(),
            enrolled_by: email,
            started_date: new Date().toISOString(),
            ...patch,
          });
      setEnrollment(saved?.id ? saved : { ...(enrollment || {}), ...patch });
      toast.success(nowComplete ? "Step complete" : "Marked as not started");
    } catch (error) {
      console.error("Journey progress error:", error);
      toast.error("Could not update this journey");
    } finally {
      setBusyKey(null);
    }
  };

  const startSignal = (step) => {
    if (step.id) {
      setOpenKey(null);
      navigate(`/signal/${step.id}`);
    }
  };

  const askAtreus = (step) => {
    if (!journey) return;
    setOpenKey(null);
    openWithContext({
      context: {
        pageType: "journey_step",
        journey_id: journey.id,
        journey_title: journey.title,
        journey_objective: journey.description,
        step_key: step?.key || null,
        step_title: step?.title || null,
        step_kind: step?.kind || null,
        journey_percent: percent,
        next_step_title: nextStep?.title || null,
      },
      starterMessage: step
        ? `I'm on "${step.title}" in my journey "${journey.title}". Help me get the most out of it.`
        : `I'm working through my journey "${journey.title}". What should I focus on next?`,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading journey…
      </div>
    );
  }

  if (!journey) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Layers className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="font-medium text-foreground">This journey is not available.</p>
        <Link
          to="/my-development"
          className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#0202ff] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to my development
        </Link>
      </div>
    );
  }

  if (notOpenYet) {
    return (
      <div className="pf-canvas min-h-screen pb-16">
        <div className="mx-auto w-full max-w-4xl px-4 pt-5 sm:px-6 lg:px-8">
          <Link
            to="/my-development"
            className="inline-flex items-center gap-2 text-sm text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)]"
          >
            <ArrowLeft className="h-4 w-4" /> My development
          </Link>

          <div className="mt-6 rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-8 text-center shadow-sm">
            <CalendarClock className="mx-auto mb-3 h-9 w-9 text-[var(--pf-muted)]/50" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--pf-muted)]">
              Starts on your hire date
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--pf-text)]">
              {journey.title}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--pf-muted)]">
              This journey opens on{" "}
              {opensOn.toLocaleDateString(undefined, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              . Your first week starts by itself — nobody has to send it to you.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pf-canvas min-h-screen pb-16">
      <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8">
        <Link
          to="/my-development"
          className="inline-flex items-center gap-2 text-sm text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)]"
        >
          <ArrowLeft className="h-4 w-4" /> My development
        </Link>

        {/* Journey hero */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] shadow-sm">
          <div className="relative h-32 w-full sm:h-44">
            {journey.thumbnail_url ? (
              <img src={journey.thumbnail_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#0202ff] via-[#2a1fd6] to-[#070a2b]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-white backdrop-blur">
                {journey.type === "learning_path" ? "Sequenced path" : "Curriculum"}
              </span>
              {due && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-white backdrop-blur">
                  {due.label}
                </span>
              )}
              {isComplete && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-medium text-white">
                  <CheckCircle2 className="h-3 w-3" /> Completed
                </span>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[var(--pf-text)]">
                  {journey.title}
                </h1>
                {journey.description && (
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--pf-muted)]">
                    {journey.description}
                  </p>
                )}
              </div>

              {nextStep && !isComplete && (
                <button
                  type="button"
                  onClick={() => openStepAt(nextStep.key)}
                  className="inline-flex flex-shrink-0 items-center gap-2 rounded-full bg-[#0202ff] px-4 py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#0101dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                >
                  <PlayCircle className="h-4 w-4" />
                  Continue
                </button>
              )}
            </div>

            {/* One progress number for the whole path */}
            <div className="mt-5 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[var(--pf-text)]">
                  {isComplete
                    ? "Every required step is done"
                    : `${doneRequired} of ${requiredSteps.length} required steps complete`}
                </p>
                <p className="text-xs font-bold tabular-nums text-[var(--pf-text)]">{percent}%</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--pf-soft)]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    isComplete ? "bg-emerald-500" : "bg-[#0202ff]"
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
              {due && (
                <p
                  className={cn(
                    "mt-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
                    DUE_TONE_CLASSES[due.tone]
                  )}
                >
                  <Clock className="h-3 w-3" /> {due.label}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Finish line */}
        {isComplete && (
          <div className="mt-5">
            <JourneyFinish
              journey={journey}
              stepCount={doneRequired}
              competencies={journey.target_competencies || []}
            />
          </div>
        )}

        {/* Path + context */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--pf-text)]">
              {view === "map" && activeLevel ? `Level ${activeLevel.numeral}` : "Your path"}
            </h2>
            <p className="text-xs text-[var(--pf-muted)]">
              {view === "list"
                ? "Every step, in order."
                : activeLevel
                ? `${activeLevel.done} of ${activeLevel.total} steps done — open a stop to work on it here.`
                : isComplete
                ? "You can revisit any level."
                : "Choose a level to enter — you won't lose your place."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Journey view"
            className="inline-flex items-center gap-0.5 rounded-full border border-[var(--pf-border)] bg-[var(--pf-surface)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "map"}
              onClick={() => {
                setView("map");
                setActiveLevelKey(null);
              }}
              className={cn(
                VIEW_BUTTON,
                view === "map"
                  ? "bg-[var(--pf-soft)] text-[var(--pf-text)]"
                  : "text-[var(--pf-muted)] hover:text-[var(--pf-text)]"
              )}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "list"}
              onClick={() => setView("list")}
              className={cn(
                VIEW_BUTTON,
                view === "list"
                  ? "bg-[var(--pf-soft)] text-[var(--pf-text)]"
                  : "text-[var(--pf-muted)] hover:text-[var(--pf-text)]"
              )}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
        </div>

        {resumeStep && (
          <button
            type="button"
            onClick={() => openStepAt(resumeStep.key)}
            className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            <History className="h-3.5 w-3.5 flex-shrink-0 text-[var(--pf-accent)]" />
            <span className="truncate">You left off on “{resumeStep.title}” — pick it up</span>
          </button>
        )}

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0" ref={pathRef}>
            {steps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--pf-soft-border)] bg-[var(--pf-surface)] p-10 text-center">
                <Layers className="mx-auto mb-3 h-8 w-8 text-[var(--pf-muted)]/40" />
                <p className="text-sm font-medium text-[var(--pf-text)]">
                  This journey has no steps yet
                </p>
                <p className="mt-1 text-xs text-[var(--pf-muted)]">
                  Its owner can add learning resources, signals and experiences.
                </p>
              </div>
            ) : view === "map" && activeLevel ? (
              <JourneyLevelPage
                key={activeLevel.key}
                level={activeLevel}
                levelCount={levels.length}
                prevLevel={prevLevel}
                nextLevel={nextLevel}
                progressMap={progressMap}
                lockedKeys={lockedKeys}
                nextKey={nextStep?.key || null}
                lastVisitedKey={lastVisited}
                onSelectStep={openStepAt}
                onOpenMap={() => setActiveLevelKey(null)}
                onOpenLevel={(level) => setActiveLevelKey(level.key)}
              />
            ) : view === "map" ? (
              <JourneyLevelMap
                levels={levels}
                onOpenLevel={(level) => setActiveLevelKey(level.key)}
              />
            ) : (
              <JourneyTrail
                steps={steps}
                sections={journey.sections}
                progressMap={progressMap}
                lockedKeys={lockedKeys}
                nextKey={nextStep?.key || null}
                resources={resources}
                busyKey={busyKey}
                journeyId={journey.id}
                onToggle={toggleStep}
                onStartSignal={startSignal}
              />
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <JourneySidePanel
              journey={journey}
              steps={steps}
              progressMap={progressMap}
              missions={missions}
              nextStep={nextStep}
              percent={percent}
              doneRequired={doneRequired}
              requiredTotal={requiredSteps.length}
              isComplete={isComplete}
              onSelectStep={openStepAt}
              onAskAtreus={askAtreus}
            />
          </aside>
        </div>
      </div>

      <JourneyStepSheet
        step={openStep}
        resource={openStep?.id ? resources[openStep.id] : null}
        done={openStep ? stepIsDone(openStep, progressMap) : false}
        busy={!!openStep && busyKey === openStep.key}
        journeyId={journey.id}
        onClose={() => setOpenKey(null)}
        onToggle={toggleStep}
        onStartSignal={startSignal}
        onAskAtreus={askAtreus}
      />
    </div>
  );
}
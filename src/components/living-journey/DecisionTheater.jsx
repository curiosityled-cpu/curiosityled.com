import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Info,
  PenLine,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import WorldArt from "@/components/living-journey/WorldArt";
import { identityFor } from "@/lib/living-journey/atlas/planetIdentity";
import useSurfaceImage from "@/hooks/useSurfaceImage";
import { ATLAS_THEME_ID } from "@/lib/living-journey/atlas/scene";
import { KindBadge, RequiredBadge } from "@/components/living-journey/MissionBadges";
import { worldFor } from "@/lib/living-journey/worlds";
import TheaterApplyReading from "@/components/living-journey/theater/TheaterApplyReading";
import TheaterApplyConversation from "@/components/living-journey/theater/TheaterApplyConversation";
import TheaterApplySignal from "@/components/living-journey/theater/TheaterApplySignal";
import TheaterApplyExperience from "@/components/living-journey/theater/TheaterApplyExperience";

const STAGES = [
  { key: "prepare", label: "Prepare", hint: "What this asks of you" },
  { key: "apply", label: "Apply", hint: "The work itself" },
  { key: "capture", label: "Capture", hint: "What you take from it" },
  { key: "reflect", label: "Reflect", hint: "What changes next" },
];

const APPLY = {
  resource: TheaterApplyReading,
  course: TheaterApplyReading,
  module: TheaterApplyConversation,
  signal: TheaterApplySignal,
  experience: TheaterApplyExperience,
};

/**
 * Decision Theater — the focused mission experience.
 *
 * Four movements, and the middle one is shaped by the activity type. Every action
 * is simulated: no player, submission, agent or progress record is involved.
 */
export default function DecisionTheater({ chapter, mission, status, themeId, onBack, onComplete }) {
  const reduce = useReducedMotion();
  // The theme travels with the activity. Galactic Odyssey frames the theater with
  // the planet the settlement stands on, so opening an activity never swaps the
  // learner into another theme's presentation.
  const cosmic = themeId === ATLAS_THEME_ID;
  const planetIdentity = useMemo(
    () => (cosmic ? identityFor(chapter.key) : null),
    [cosmic, chapter.key]
  );
  const surface = useSurfaceImage(planetIdentity, 900);
  const planetSurface = cosmic ? surface.url : null;
  const [stage, setStage] = useState(0);
  const [capture, setCapture] = useState("");
  const Apply = APPLY[mission.kind] || TheaterApplyReading;
  // The chapter's configured scenario image frames the theater; where the
  // presentation sets none, the chapter's own world does. The
  // leadership-conversation image is scenario imagery only, never a role world.
  const world = worldFor(chapter.scenarioWorldId || chapter.worldId || "leadership_conversation");
  const completed = status === "completed";
  const isLast = stage === STAGES.length - 1;

  const finish = () => (completed ? onBack() : onComplete());

  const headerInner = (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <KindBadge kind={mission.kind} />
        <RequiredBadge required={mission.required} />
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
          Decision Theater · simulated
        </span>
      </div>
      <h1 className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl">
        {mission.title}
      </h1>
    </>
  );

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {chapter.label}
      </button>

      <div className="overflow-hidden rounded-2xl border border-border">
        {cosmic ? (
          <div
            className="relative h-[150px] bg-[#05070d] bg-cover bg-center sm:h-[190px]"
            style={planetSurface ? { backgroundImage: `url(${planetSurface})` } : undefined}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/25" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">{headerInner}</div>
          </div>
        ) : (
          <WorldArt world={world} rounded="rounded-none" className="h-[150px] sm:h-[190px]">
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">{headerInner}</div>
          </WorldArt>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_290px] lg:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STAGES.map((item, index) => {
              const active = index === stage;
              const done = index < stage;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStage(index)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors",
                    active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px]",
                      active ? "bg-background text-foreground" : done ? "bg-emerald-500 text-white" : "bg-foreground/10"
                    )}
                  >
                    {done ? <Check className="h-2.5 w-2.5" /> : index + 1}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <motion.div
            key={STAGES[stage].key}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            className="mt-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              {STAGES[stage].label} · {STAGES[stage].hint}
            </p>

            {stage === 0 && (
              <div className="mt-2 space-y-3">
                <h2 className="text-base font-extrabold tracking-tight">What this mission asks</h2>
                {mission.summary && (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{mission.summary}</p>
                )}

                <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-800">
                    <Brain className="h-3.5 w-3.5" /> Mock Atreus · preparation
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {(mission.prepare || []).map((line) => (
                      <li key={line} className="flex items-start gap-1.5 text-[13px] leading-relaxed text-violet-950">
                        <span className="mt-[0.4rem] h-1 w-1 shrink-0 rounded-full bg-violet-500" />
                        {line}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[10.5px] text-violet-700">
                    Scripted preparation text from the fixture. The live agent is not called.
                  </p>
                </div>
              </div>
            )}

            {stage === 1 && <Apply mission={mission} />}

            {stage === 2 && (
              <div className="mt-2 space-y-3">
                <h2 className="text-base font-extrabold tracking-tight">What you take from this</h2>
                <label htmlFor="lj-capture" className="block text-[12.5px] text-muted-foreground">
                  One or two sentences you would want to remember on a bad night.
                </label>
                <textarea
                  id="lj-capture"
                  value={capture}
                  onChange={(e) => setCapture(e.target.value)}
                  rows={4}
                  placeholder="The thing I would otherwise forget is…"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                />
                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <Info className="mt-px h-3 w-3 shrink-0" />
                  Kept in this page only. Nothing is written to a portfolio, evidence record or Atreus memory.
                </p>
              </div>
            )}

            {stage === 3 && (
              <div className="mt-2 space-y-3">
                <h2 className="text-base font-extrabold tracking-tight">What changes next</h2>
                <ul className="space-y-2">
                  {(mission.reflect || ["What will you do differently on the next shift?"]).map((line) => (
                    <li key={line} className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-[13px] leading-relaxed">
                      <PenLine className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-[12.5px] leading-relaxed text-violet-950">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-800">
                    <Brain className="h-3.5 w-3.5" /> Mock Atreus · closing
                  </p>
                  <p className="mt-1.5">
                    This is where a live coach would press on the answer. In the prototype the mission simply
                    closes, and the chapter records the completion locally.
                  </p>
                </div>
              </div>
            )}
          </motion.div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 text-xs"
              onClick={() => setStage((s) => Math.max(0, s - 1))}
              disabled={stage === 0}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>

            {isLast ? (
              <Button
                size="sm"
                className="h-9 gap-1.5 bg-[#0202ff] text-xs font-semibold text-white hover:bg-[#0101dd]"
                onClick={finish}
              >
                {completed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Close review
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> Finish mission (prototype)
                  </>
                )}
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-9 gap-1.5 bg-[#0202ff] text-xs font-semibold text-white hover:bg-[#0101dd]"
                onClick={() => setStage((s) => Math.min(STAGES.length - 1, s + 1))}
              >
                Next: {STAGES[stage + 1].label} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        <aside className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Mission
          </p>
          <h2 className="text-sm font-extrabold leading-snug tracking-tight">{mission.title}</h2>
          <dl className="space-y-2 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Chapter</dt>
              <dd className="truncate font-semibold">{chapter.label}</dd>
            </div>
            {mission.minutes ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Time</dt>
                <dd className="inline-flex items-center gap-1 font-semibold">
                  <Clock className="h-3 w-3" /> {mission.minutes} min
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Commitment</dt>
              <dd className="font-semibold">{mission.required === false ? "Optional" : "Required"}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">State</dt>
              <dd className="font-semibold capitalize">{status}</dd>
            </div>
          </dl>
          <p className="rounded-lg border border-dashed border-border px-2.5 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
            P1 prototype. Finishing a mission changes only this tab's mock state, and resetting the fixture
            returns it to its starting point.
          </p>
        </aside>
      </div>
    </div>
  );
}
import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Compass, Eye, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProgressRing from "@/components/living-journey/ProgressRing";
import WorldArt from "@/components/living-journey/WorldArt";
import { worldFor } from "@/lib/living-journey/worlds";

/**
 * Chapter completion recap: what the chapter closed, an optional reflection that
 * stays in the browser, and the next chapter — revealed or honestly locked.
 */
export default function ChapterRecap({ row, derived, nextRow, onOverview, onNextChapter, onPreviewChapter }) {
  const reduce = useReducedMotion();
  const [reflection, setReflection] = useState("");
  const recap = row.chapter.recap || {};
  const world = worldFor(nextRow?.chapter.worldId);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }}
      className="mx-auto max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 sm:py-8"
    >
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Chapter complete
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{recap.title || row.chapter.label}</h1>
            {recap.body && (
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-emerald-900/80">{recap.body}</p>
            )}
          </div>
          <ProgressRing
            value={derived.progress.percent}
            label="Journey progress"
            sublabel={`${derived.progress.chaptersComplete} of ${derived.progress.chaptersTotal} chapters closed`}
          />
        </div>

        {recap.highlights?.length > 0 && (
          <ul className="mt-5 grid gap-2 sm:grid-cols-3">
            {recap.highlights.map((item) => (
              <li
                key={item}
                className="rounded-xl border border-emerald-200 bg-white/70 p-3 text-[12.5px] leading-snug text-emerald-950"
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-extrabold tracking-tight">Reflective debrief (optional)</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Mock reflection: written here, kept in this browser tab only, and never sent to Atreus.
        </p>
        <label htmlFor="lj-recap-reflection" className="sr-only">
          Your reflection on this chapter
        </label>
        <textarea
          id="lj-recap-reflection"
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          rows={3}
          placeholder={row.chapter.debriefPrompt || "What changed in how you lead this unit?"}
          className="mt-2.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
        />
      </div>

      {nextRow ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="grid sm:grid-cols-[220px_1fr]">
            <WorldArt world={world} rounded="rounded-none" className="h-32 sm:h-full">
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <p className="absolute inset-x-0 bottom-0 p-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
                {nextRow.chapter.range}
              </p>
            </WorldArt>
            <div className="p-5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                {nextRow.locked ? <Lock className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                {nextRow.locked ? "Next chapter · locked" : "Next chapter"}
              </p>
              <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">{nextRow.chapter.label}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{nextRow.chapter.objective}</p>
              {nextRow.locked && (
                <p className="mt-2 text-[12px] font-semibold text-amber-700">{nextRow.gateReason}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {nextRow.locked ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => onPreviewChapter(nextRow.chapter.key)}
                  >
                    <Eye className="h-3.5 w-3.5" /> Read-only preview
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="h-8 gap-1.5 bg-[#0202ff] text-xs text-white hover:bg-[#0101dd]"
                    onClick={() => onNextChapter(nextRow.chapter.key)}
                  >
                    Continue to {nextRow.chapter.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs" onClick={onOverview}>
                  <Compass className="h-3.5 w-3.5" /> Back to overview
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-extrabold tracking-tight">This is the last chapter</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Nothing follows it in this fixture. Returning to the overview shows the journey as it now stands.
          </p>
          <Button size="sm" variant="outline" className="mt-3 h-8 gap-1.5 text-xs" onClick={onOverview}>
            <Compass className="h-3.5 w-3.5" /> Back to overview
          </Button>
        </div>
      )}
    </motion.div>
  );
}
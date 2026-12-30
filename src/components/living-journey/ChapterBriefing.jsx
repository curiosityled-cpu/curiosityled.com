import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Compass, X } from "lucide-react";

/**
 * The chapter's opening note: short, dismissible, and never a gate.
 *
 * The chapter heading above already states the objective, so this strip appears
 * only when the briefing carries something the heading does not — its points, or
 * copy of its own. With the supplied fixtures the two are the same sentence, so
 * no briefing panel is shown at all: nothing to read twice, and nothing to click
 * past before reaching the environment.
 */
export default function ChapterBriefing({ chapter, onDismiss }) {
  const reduce = useReducedMotion();
  const briefing = chapter.briefing;
  if (!briefing) return null;

  const points = briefing.points || [];
  const body = (briefing.body || "").trim();
  const copy = !body || body === (chapter.objective || "").trim() ? null : body;
  if (!copy && points.length === 0) return null;

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.24, ease: "easeOut" }}
      aria-label={`Chapter briefing: ${chapter.label}`}
      className="flex items-start gap-2.5 rounded-xl border border-[#0202ff]/20 bg-[#0202ff]/[0.04] px-3 py-2.5"
    >
      <span className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#0202ff] text-white">
        <Compass className="h-3.5 w-3.5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          Briefing · {chapter.range}
        </p>
        {copy && <p className="mt-0.5 text-[12.5px] leading-relaxed">{copy}</p>}
        {points.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-1.5 text-[12px] leading-snug">
                <span className="mt-[0.35rem] h-1 w-1 shrink-0 rounded-full bg-[#0202ff]" />
                {point}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss briefing"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-[#0202ff]/10 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.section>
  );
}
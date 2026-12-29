import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Chapter entry briefing: brief, skippable, and never a gate in itself. */
export default function ChapterBriefing({ chapter, onStart, onSkip }) {
  const reduce = useReducedMotion();
  const briefing = chapter.briefing;
  if (!briefing) return null;

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.28, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl border border-[#0202ff]/25 bg-[#0202ff]/[0.04] p-4 sm:p-5"
      aria-label={`Chapter briefing: ${chapter.label}`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0202ff] text-white">
          <Compass className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
            Chapter briefing · {chapter.range}
          </p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight">{briefing.title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{briefing.body}</p>
          {briefing.points?.length > 0 && (
            <ul className="mt-2.5 space-y-1">
              {briefing.points.map((point) => (
                <li key={point} className="flex items-start gap-1.5 text-[12.5px] leading-snug">
                  <span className="mt-[0.35rem] h-1 w-1 shrink-0 rounded-full bg-[#0202ff]" />
                  {point}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" className="h-8 gap-1.5 bg-[#0202ff] text-xs text-white hover:bg-[#0101dd]" onClick={onStart}>
              Start the chapter <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs text-muted-foreground" onClick={onSkip}>
              <X className="h-3.5 w-3.5" /> Skip briefing
            </Button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
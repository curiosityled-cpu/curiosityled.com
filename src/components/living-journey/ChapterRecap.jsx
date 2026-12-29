import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Award } from "lucide-react";
import { chapterProgress } from "@/lib/livingJourney/chapterState";

/**
 * What a finished chapter says back. It only appears when every step in the
 * chapter is done in the source, and it names what was actually done rather than
 * claiming a skill was mastered.
 */
export default function ChapterRecap({ chapter, journeyKey, nextChapter }) {
  if (!chapter || chapter.state !== "done") return null;
  const progress = chapterProgress(chapter);

  return (
    <section
      aria-labelledby="recap-heading"
      className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5"
    >
      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Chapter closed
      </p>
      <h2
        id="recap-heading"
        className="mt-1.5 text-[17px] font-extrabold leading-snug tracking-tight text-emerald-950"
      >
        {chapter.label} · {progress.done} of {progress.total} required steps done
      </h2>
      {chapter.recap && (
        <p className="mt-1.5 text-[13px] leading-relaxed text-emerald-900">{chapter.recap}</p>
      )}

      {chapter.earned && (
        <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-white/70 p-3">
          <Award className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <p className="text-[13px] font-bold text-emerald-950">{chapter.earned.title}</p>
            <p className="text-[12px] leading-relaxed text-emerald-800">{chapter.earned.detail}</p>
          </div>
        </div>
      )}

      {nextChapter && (
        <Link
          to={`/journey-preview/${journeyKey}/${nextChapter.key}`}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          On to {nextChapter.label}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
import React from "react";
import { CheckCircle2, Link2, User } from "lucide-react";
import { supportOf } from "@/lib/firstYearJourneys";

export default function MilestoneCard({ milestone }) {
  const level = supportOf(milestone.support);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 transition-shadow hover:shadow-[0_16px_40px_-32px_rgba(23,22,20,0.6)]">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${level.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${level.dot}`} />
          {level.short}
        </span>
        <span className="flex max-w-[58%] items-start gap-1.5 text-right text-[11px] leading-snug text-stone-500">
          <User className="mt-px h-3 w-3 shrink-0" />
          <span>{milestone.owner}</span>
        </span>
      </div>

      <h3 className="mt-3 text-[17px] font-bold leading-snug text-stone-900">
        {milestone.title}
      </h3>

      <p className="mt-2 text-[13.5px] leading-relaxed text-stone-600">{milestone.cx}</p>

      <div className="mt-auto space-y-2 border-t border-stone-100 pt-3.5">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <p className="text-[12.5px] leading-snug text-stone-600">
            <span className="font-semibold text-stone-800">Evidence: </span>
            {milestone.evidence}
          </p>
        </div>
        {milestone.depends && (
          <div className="flex items-start gap-2">
            <Link2 className="mt-px h-3.5 w-3.5 shrink-0 text-stone-400" />
            <p className="text-[12.5px] leading-snug text-stone-500">
              <span className="font-semibold text-stone-600">Depends on: </span>
              {milestone.depends}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
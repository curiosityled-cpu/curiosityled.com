import React from "react";
import { SUPPORT } from "@/lib/firstYearJourneys";

const ORDER = ["delivered", "tracked", "linked"];

export default function SupportLegend() {
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
          How to read every milestone
        </h2>
        <p className="text-[13px] text-stone-500">
          Nothing here is labelled delivered unless the platform does it.
        </p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {ORDER.map((key) => {
          const level = SUPPORT[key];
          return (
            <div
              key={key}
              className="rounded-xl border border-stone-200 bg-white px-4 py-3"
            >
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${level.dot}`} />
                <span className="text-[13px] font-bold text-stone-900">{level.label}</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-stone-600">
                {level.blurb}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
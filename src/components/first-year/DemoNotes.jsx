import React from "react";
import { ArrowUpRight } from "lucide-react";
import { SOURCES } from "@/lib/firstYearJourneys";

export default function DemoNotes({ profile }) {
  return (
    <section className="mt-14 grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
          What to point at in the demo
        </h2>
        <ol className="mt-4 space-y-3">
          {profile.demoNotes.map((note, index) => (
            <li key={note} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-900 text-[11px] font-bold text-white">
                {index + 1}
              </span>
              <p className="text-[13.5px] leading-relaxed text-stone-700">{note}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
          Where this comes from
        </h2>
        <ul className="mt-4 space-y-3">
          {SOURCES.map((source) => (
            <li key={source.label}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-start gap-1.5 text-[13.5px] font-semibold leading-snug text-stone-900 hover:text-[#0202ff]"
              >
                <span>{source.label}</span>
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40 group-hover:opacity-100" />
              </a>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-stone-500">
                {source.note}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-5 border-t border-stone-100 pt-4 text-[12px] leading-relaxed text-stone-500">
          We deliberately leave out the widely repeated "60% of new managers fail in two
          years" line: it is industry shorthand rather than a single verifiable study, and
          a demo built on a number a buyer can challenge is a demo that loses the room.
        </p>
      </div>
    </section>
  );
}
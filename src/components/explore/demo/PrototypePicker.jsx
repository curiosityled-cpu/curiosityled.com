import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GitBranch, Layers } from "lucide-react";
import { PROTOTYPES } from "@/lib/exploreDemo/prototypes";
import { OUTCOMES } from "@/lib/exploreDemo/outcomes";
import { DEMO_LOGO } from "@/components/explore/demo/demoBrand";

const ICONS = {
  lifecycle: GitBranch,
  moments: Layers,
};

/**
 * The first choice: which of the two prototypes to review. Both keep the same
 * three use cases, so the comparison is about structure, not content.
 */
export default function PrototypePicker({ onPick }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-5 sm:px-6">
        <img src={DEMO_LOGO} alt="" className="h-8 w-8 object-contain" />
        <span className="text-[15px] font-bold tracking-tight text-foreground">Curiosity Led</span>
        <Link
          to="/"
          className="ml-auto text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Back to the site
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#0202ff]">
          Two prototypes to compare
        </p>
        <h1 className="mt-2 max-w-2xl text-[30px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-[40px]">
          The same product, told two ways
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-[1.6] text-muted-foreground">
          Both run one continuous storyline of four acts, joined by a chapter card between each. The
          only difference is how the acts are framed. Walk one, then the other, and keep the one that
          lands.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {PROTOTYPES.map((prototype) => {
            const Icon = ICONS[prototype.id] || Layers;
            return (
              <button
                key={prototype.id}
                type="button"
                onClick={() => onPick(prototype.id)}
                className="group flex flex-col rounded-2xl border border-border bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#0202ff]/40 hover:shadow-lg"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {prototype.short}
                </span>
                <span className="mt-1 text-[17px] font-bold leading-snug text-foreground">
                  {prototype.label}
                </span>
                <span className="mt-2 flex-1 text-[12.5px] leading-[1.55] text-muted-foreground">
                  {prototype.blurb}
                </span>

                {prototype.beats && (
                  <span className="mt-3 flex flex-wrap gap-1">
                    {prototype.beats.map((beat) => (
                      <span
                        key={beat}
                        className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                      >
                        {beat}
                      </span>
                    ))}
                  </span>
                )}

                <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0202ff]">
                  Walk this one
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
          <span>{OUTCOMES.length} acts, one storyline</span>
          <span className="text-border">·</span>
          <span>Click-through only</span>
          <span className="text-border">·</span>
          <span>Illustrative data, no real organisation is touched</span>
        </div>
      </main>
    </div>
  );
}
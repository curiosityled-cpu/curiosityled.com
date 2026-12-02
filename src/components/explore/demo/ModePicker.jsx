import React from "react";
import { Link } from "react-router-dom";
import { MousePointerClick, GitBranch, Play, ArrowRight } from "lucide-react";
import { MODES } from "@/lib/exploreDemo/modes";
import { DEMO_LOGO } from "@/components/explore/demo/demoBrand";

const ICONS = {
  pointer: MousePointerClick,
  branch: GitBranch,
  play: Play,
};

export default function ModePicker({ onPick }) {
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
          Interactive walkthrough
        </p>
        <h1 className="mt-2 max-w-2xl text-[30px] font-bold leading-[1.1] tracking-tight text-foreground sm:text-[40px]">
          See the work, not the feature list
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-[1.6] text-muted-foreground">
          Pick how you want to move through the product. Every mode uses the same three use cases,
          so you can compare them side by side and keep the one that lands.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {MODES.map((mode) => {
            const Icon = ICONS[mode.icon] || Play;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onPick(mode.id)}
                className="group flex flex-col rounded-2xl border border-border bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#0202ff]/40 hover:shadow-lg"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {mode.short}
                </span>
                <span className="mt-1 text-[16px] font-bold leading-snug text-foreground">
                  {mode.label}
                </span>
                <span className="mt-2 flex-1 text-[12.5px] leading-[1.55] text-muted-foreground">
                  {mode.description}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0202ff]">
                  Try this way
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-6 text-[11.5px] text-muted-foreground">
          Illustrative data throughout. The walkthrough never reads or changes a real organisation.
        </p>
      </main>
    </div>
  );
}
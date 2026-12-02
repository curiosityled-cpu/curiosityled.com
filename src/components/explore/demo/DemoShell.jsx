import React from "react";
import { Home, Target, Dumbbell, RotateCcw, X } from "lucide-react";
import { DEMO_LOGO } from "@/components/explore/demo/demoBrand";

const NAV = [
  { label: "Lead", icon: Home },
  { label: "Perform", icon: Target },
  { label: "Develop", icon: Dumbbell },
];

/**
 * The working app's shell, so the walkthrough happens inside the product rather
 * than on a slide about it. Only the thin bar at the top is demo furniture.
 */
export default function DemoShell({ nav, outcome, mode, stepIndex, total, onRestart, onExit, children }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2.5 border-b border-border bg-card px-3 sm:px-5">
        <img src={DEMO_LOGO} alt="" className="h-7 w-7 flex-shrink-0 object-contain" />
        <span className="text-[15px] font-bold tracking-tight text-foreground">Curiosity Led</span>
        <span className="rounded-full bg-[#0202ff]/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#0202ff]">
          Demo
        </span>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden max-w-[20rem] truncate text-[11.5px] text-muted-foreground lg:block">
            {outcome?.title}
          </span>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Restart</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-14 z-20 hidden w-60 flex-col border-r border-border bg-card px-3 py-4 md:flex">
        <nav className="space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.label === nav;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-[#0202ff] text-white shadow-sm" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {item.label}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto rounded-xl border border-border px-3 py-3">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {mode?.label}
          </p>
          <div className="mt-2 flex items-center gap-1">
            {Array.from({ length: total }).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  i < stepIndex ? "bg-[#0202ff]" : i === stepIndex ? "bg-[#0202ff]/50" : "bg-border"
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-[10.5px] text-muted-foreground">
            Step {Math.min(stepIndex + 1, total)} of {total}
          </p>
        </div>
      </aside>

      <main className="pt-14 md:pl-60">
        <div className="mx-auto max-w-5xl px-4 pb-48 pt-5 sm:px-6">{children}</div>
      </main>
    </div>
  );
}
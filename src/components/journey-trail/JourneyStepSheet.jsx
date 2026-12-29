import React from "react";
import { Brain } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import JourneyStepPanel from "@/components/journey-trail/JourneyStepPanel";
import { STEP_STYLE } from "@/components/journey-trail/JourneyMap";
import { cn } from "@/lib/utils";

/**
 * One step, opened as a focused activity from the path. The sheet keeps the
 * journey behind it, so finishing a step returns the learner to their place.
 */
export default function JourneyStepSheet({
  step,
  resource,
  done,
  busy,
  journeyId,
  onClose,
  onToggle,
  onStartSignal,
  onAskAtreus,
}) {
  const style = STEP_STYLE[step?.kind] || STEP_STYLE.resource;

  return (
    <Sheet open={!!step} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {step && (
          <>
            <SheetHeader className="text-left">
              <span
                className={cn(
                  "inline-flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  style.soft
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                {style.label}
              </span>
              <SheetTitle className="text-lg leading-snug">{step.title}</SheetTitle>
              {step.subtitle && (
                <SheetDescription className="capitalize">{step.subtitle}</SheetDescription>
              )}
            </SheetHeader>

            <div className="mt-4">
              <JourneyStepPanel
                step={step}
                resource={resource}
                done={done}
                busy={busy}
                journeyId={journeyId}
                onToggle={onToggle}
                onStartSignal={onStartSignal}
              />
            </div>

            <button
              type="button"
              onClick={() => onAskAtreus?.(step)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3.5 py-2 text-[12px] font-semibold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)]"
            >
              <Brain className="h-3.5 w-3.5 text-[#0202ff] dark:text-blue-300" />
              Ask Atreus about this step
            </button>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
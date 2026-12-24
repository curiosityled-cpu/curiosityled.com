import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Check, ArrowLeft, Trash2 } from "lucide-react";
import JourneyStepRow from "./JourneyStepRow";

/**
 * The proposed journey, week by week, with the reasoning next to it. Approving
 * is the only thing here that writes anything into the person's development.
 */
export default function JourneyDraftReview({ draft, busy, onPatch, onApprove, onDiscard }) {
  const components = draft.components || [];
  const kept = components.filter((c) => !c.removed);

  const weeks = kept.reduce((acc, step) => {
    const week = Number(step.week) || 1;
    acc[week] = [...(acc[week] || []), step];
    return acc;
  }, {});
  const weekNumbers = Object.keys(weeks).map(Number).sort((a, b) => a - b);

  const fromLibrary = kept.filter((c) => c.evidence_basis === "library").length;
  const minutes = kept.reduce((sum, c) => sum + (Number(c.duration_minutes) || 30), 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{draft.title}</h3>
          {draft.rationale && <p className="mt-1.5 text-sm text-gray-600">{draft.rationale}</p>}
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
            <span>{kept.length} steps over {weekNumbers.length} {weekNumbers.length === 1 ? "week" : "weeks"}</span>
            <span>{Math.round(minutes / 60 * 10) / 10} hours in total</span>
            {fromLibrary > 0 && <span>{fromLibrary} from your library</span>}
          </div>
        </div>

        <div className="space-y-5">
          {weekNumbers.map((week) => (
            <div key={week}>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                Week {week}
              </p>
              <div className="space-y-2">
                {weeks[week].map((step) => (
                  <JourneyStepRow key={step.id} step={step} busy={busy} onPatch={onPatch} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {components.some((c) => c.removed) && (
          <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Taken out</p>
            {components.filter((c) => c.removed).map((step) => (
              <JourneyStepRow key={step.id} step={step} busy={busy} onPatch={onPatch} />
            ))}
          </div>
        )}

        <p className="text-xs text-gray-500">
          Nothing has been added to your development yet. Approving creates the journey, its
          assignments and any reminders you've left on.
        </p>
      </div>

      <div className="sticky bottom-0 flex items-center gap-2 border-t border-gray-200 bg-white p-3 md:p-4">
        <Button variant="ghost" size="sm" onClick={onDiscard} disabled={busy}>
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          Discard
        </Button>
        <div className="flex-1" />
        <Button
          onClick={onApprove}
          disabled={busy || kept.length === 0}
          className="text-white"
          style={{ backgroundColor: "#0202ff" }}
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Applying…
            </>
          ) : (
            <>
              <Check className="mr-2 h-4 w-4" />
              Approve {kept.length} {kept.length === 1 ? "step" : "steps"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
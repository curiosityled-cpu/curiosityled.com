import React, { useState } from "react";
import { X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import JourneyIntake from "./JourneyIntake";
import JourneyDraftReview from "./JourneyDraftReview";
import JourneyApplied from "./JourneyApplied";

const errorText = (error, fallback) =>
  error?.response?.data?.error || error?.data?.error || error?.message || fallback;

/**
 * The journey studio, inside Atreus. Everything a person's development journey
 * goes through happens here: propose, shape, approve — and the middle one can
 * take as long as it needs, because nothing is committed until the last.
 */
export default function JourneyStudio({ onClose }) {
  const [phase, setPhase] = useState("intake");
  const [draft, setDraft] = useState(null);
  const [applied, setApplied] = useState(null);
  const [journeyId, setJourneyId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async ({ goal, weeklyHours, source }) => {
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("atreusJourney", {
        action: "generate",
        goal,
        weekly_hours: weeklyHours,
        source,
      });
      setDraft(res.data.draft);
      setPhase("review");
    } catch (e) {
      setError(errorText(e, "Atreus could not build a journey from that. Try describing it differently."));
    } finally {
      setBusy(false);
    }
  };

  const patch = async (componentId, changes) => {
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("atreusJourney", {
        action: "patch_component",
        draft_id: draft.id,
        component_id: componentId,
        changes,
      });
      setDraft(res.data.draft);
    } catch (e) {
      setError(errorText(e, "That change could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("atreusJourney", {
        action: "approve",
        draft_id: draft.id,
      });
      setApplied(res.data.applied_summary || null);
      setJourneyId(res.data.journey_id || draft.journey_id || null);
      setPhase("applied");
    } catch (e) {
      setError(errorText(e, "The journey could not be applied. Nothing was changed."));
    } finally {
      setBusy(false);
    }
  };

  const discard = async () => {
    if (!draft) return onClose();
    setBusy(true);
    try {
      await base44.functions.invoke("atreusJourney", { action: "discard", draft_id: draft.id });
      onClose();
    } catch (e) {
      setError(errorText(e, "That draft could not be discarded."));
      setBusy(false);
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-white">
      <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0202ff]" />
          <h3 className="text-sm font-semibold text-gray-900">Journey studio</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8" title="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {error && phase !== "intake" && (
        <div className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {phase === "intake" && <JourneyIntake onGenerate={generate} busy={busy} error={error} />}

      {phase === "review" && draft && (
        <JourneyDraftReview
          draft={draft}
          busy={busy}
          onPatch={patch}
          onApprove={approve}
          onDiscard={discard}
        />
      )}

      {phase === "applied" && (
        <JourneyApplied applied={applied} journeyId={journeyId} onClose={onClose} />
      )}
    </div>
  );
}
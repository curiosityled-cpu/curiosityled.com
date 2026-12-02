/**
 * /explore — the guided walkthrough.
 *
 * A visitor picks how they want to move (click through it, choose what happens
 * next, or watch it run), then picks the outcome they care about, and walks the
 * real screens until they reach it. Voice and text narration run alongside.
 *
 * Each mode is one file in src/components/explore/modes plus one entry in
 * src/lib/exploreDemo/modes.js — removing a mode is those two deletions.
 */
import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { getOutcome } from "@/lib/exploreDemo/outcomes";
import { getMode } from "@/lib/exploreDemo/modes";
import ModePicker from "@/components/explore/demo/ModePicker";
import OutcomePicker from "@/components/explore/demo/OutcomePicker";
import ObserveMode from "@/components/explore/modes/ObserveMode";
import ClickThroughMode from "@/components/explore/modes/ClickThroughMode";
import GuidedChoicesMode from "@/components/explore/modes/GuidedChoicesMode";

const RUNNERS = {
  click: ClickThroughMode,
  choices: GuidedChoicesMode,
  observe: ObserveMode,
};

export default function Explore() {
  const [modeId, setModeId] = useState(null);
  const [outcomeId, setOutcomeId] = useState(null);

  const mode = getMode(modeId);
  const outcome = getOutcome(outcomeId);

  useEffect(() => {
    document.title = "Curiosity Led — see it work";
    base44.analytics.track({ eventName: "explore_demo_view", properties: { entry: "direct" } });
    return () => {
      document.title = "Curiosity Led";
    };
  }, []);

  useEffect(() => {
    if (modeId) {
      base44.analytics.track({ eventName: "explore_mode_selected", properties: { mode: modeId } });
    }
  }, [modeId]);

  useEffect(() => {
    if (outcomeId) {
      base44.analytics.track({
        eventName: "explore_outcome_selected",
        properties: { mode: modeId, outcome: outcomeId },
      });
    }
  }, [outcomeId, modeId]);

  const Runner = mode ? RUNNERS[mode.id] : null;

  if (!mode) {
    return <ModePicker onPick={setModeId} />;
  }

  if (!outcome || !Runner) {
    return (
      <OutcomePicker
        mode={mode}
        onPick={setOutcomeId}
        onBack={() => {
          setOutcomeId(null);
          setModeId(null);
        }}
      />
    );
  }

  return (
    <Runner
      key={`${mode.id}-${outcome.id}`}
      outcome={outcome}
      mode={mode}
      onExit={() => setOutcomeId(null)}
      onAnother={() => setOutcomeId(null)}
      onMode={() => {
        setOutcomeId(null);
        setModeId(null);
      }}
    />
  );
}
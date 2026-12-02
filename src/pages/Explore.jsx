/**
 * /explore — the walkthrough, in two reviewable prototypes.
 *
 * A visitor picks a prototype (a lifecycle arc, or a set of curated moments),
 * then one of the same three use cases, and clicks their way through the real
 * screens until the outcome is reached. Both prototypes use one runner; the
 * only difference is the order and labelling of the steps.
 */
import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { getPrototype } from "@/lib/exploreDemo/prototypes";
import { getOutcome, getSteps } from "@/lib/exploreDemo/outcomes";
import PrototypePicker from "@/components/explore/demo/PrototypePicker";
import OutcomePicker from "@/components/explore/demo/OutcomePicker";
import WalkthroughRun from "@/components/explore/demo/WalkthroughRun";

export default function Explore() {
  const [prototypeId, setPrototypeId] = useState(null);
  const [outcomeId, setOutcomeId] = useState(null);

  const prototype = getPrototype(prototypeId);
  const outcome = getOutcome(outcomeId);
  const steps = getSteps(outcome, prototypeId);

  useEffect(() => {
    document.title = "Curiosity Led — see it work";
    base44.analytics.track({ eventName: "explore_demo_view", properties: { entry: "direct" } });
    return () => {
      document.title = "Curiosity Led";
    };
  }, []);

  useEffect(() => {
    if (prototypeId) {
      base44.analytics.track({
        eventName: "explore_prototype_selected",
        properties: { prototype: prototypeId },
      });
    }
  }, [prototypeId]);

  useEffect(() => {
    if (outcomeId) {
      base44.analytics.track({
        eventName: "explore_outcome_selected",
        properties: { prototype: prototypeId, outcome: outcomeId },
      });
    }
  }, [outcomeId, prototypeId]);

  if (!prototype) {
    return <PrototypePicker onPick={setPrototypeId} />;
  }

  if (!outcome || steps.length === 0) {
    return (
      <OutcomePicker
        prototype={prototype}
        onPick={setOutcomeId}
        onBack={() => {
          setOutcomeId(null);
          setPrototypeId(null);
        }}
      />
    );
  }

  return (
    <WalkthroughRun
      key={`${prototype.id}-${outcome.id}`}
      prototype={prototype}
      outcome={outcome}
      steps={steps}
      onExit={() => setOutcomeId(null)}
      onAnother={() => setOutcomeId(null)}
      onPrototype={() => {
        setOutcomeId(null);
        setPrototypeId(null);
      }}
    />
  );
}
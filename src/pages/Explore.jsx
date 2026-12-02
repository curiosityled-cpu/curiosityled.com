/**
 * /explore — the walkthrough.
 *
 * One storyline, walked in order: four acts, each a use case, joined by a
 * chapter card that says where the visitor is and what changes next. The
 * prototype choice only changes how each act is framed — the run is the same,
 * so a visitor can follow one thread from a shift check-in to the board pack.
 */
import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { getPrototype } from "@/lib/exploreDemo/prototypes";
import { getStoryline } from "@/lib/exploreDemo/outcomes";
import PrototypePicker from "@/components/explore/demo/PrototypePicker";
import WalkthroughRun from "@/components/explore/demo/WalkthroughRun";

export default function Explore() {
  const [prototypeId, setPrototypeId] = useState(null);

  const prototype = getPrototype(prototypeId);
  const { steps, acts } = useMemo(() => getStoryline(prototypeId), [prototypeId]);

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
        eventName: "explore_storyline_started",
        properties: { prototype: prototypeId, acts: acts.length, steps: steps.length },
      });
    }
  }, [prototypeId, acts.length, steps.length]);

  if (!prototype) {
    return <PrototypePicker onPick={setPrototypeId} />;
  }

  return (
    <WalkthroughRun
      key={prototype.id}
      prototype={prototype}
      steps={steps}
      acts={acts}
      onExit={() => setPrototypeId(null)}
      onPrototype={() => setPrototypeId(null)}
    />
  );
}
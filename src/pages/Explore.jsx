/**
 * /explore — the walkthrough.
 *
 * One storyline, walked in order: five acts, each a moment in the product,
 * joined by a chapter card that says where the visitor is and what changes next.
 * It opens straight into act one — what Curiosity Led is and who it is for —
 * and closes on the invitation to book a demo.
 */
import React, { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { getPrototype, TRACK } from "@/lib/exploreDemo/prototypes";
import { getStoryline } from "@/lib/exploreDemo/outcomes";
import WalkthroughRun from "@/components/explore/demo/WalkthroughRun";

export default function Explore() {
  const navigate = useNavigate();
  const prototype = getPrototype(TRACK);
  const { steps, acts } = useMemo(() => getStoryline(TRACK), []);

  useEffect(() => {
    document.title = "Curiosity Led — see it work";
    base44.analytics.track({
      eventName: "explore_storyline_started",
      properties: { track: TRACK, acts: acts.length, steps: steps.length },
    });
    return () => {
      document.title = "Curiosity Led";
    };
  }, [acts.length, steps.length]);

  return (
    <WalkthroughRun
      prototype={prototype}
      steps={steps}
      acts={acts}
      onExit={() => navigate("/")}
    />
  );
}
/**
 * /explore — the board walkthrough.
 *
 * Six acts, each one an outcome rather than a feature tour: who sees what, a
 * frontline day, the read up the line, the year of evidence, recognition that
 * fits the role, and the onboarding journey. Every screen mirrors the working
 * app; the content lives in src/lib/exploreBoardDemo.js.
 */
import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { ACTS } from "@/lib/exploreBoardDemo";
import DemoChrome from "@/components/explore/board/DemoChrome";
import DataSourceStrip from "@/components/explore/board/DataSourceStrip";
import ActHierarchy from "@/components/explore/board/ActHierarchy";
import ActFrontline from "@/components/explore/board/ActFrontline";
import ActUpward from "@/components/explore/board/ActUpward";
import ActEvidence from "@/components/explore/board/ActEvidence";
import ActMilestones from "@/components/explore/board/ActMilestones";
import ActAcademy from "@/components/explore/board/ActAcademy";

// Acts that lean on an outside system, and so carry the source disclosure.
const SHOW_SOURCES = new Set(["frontline", "upward", "academy"]);

export default function Explore() {
  const [act, setAct] = useState(0);
  const current = ACTS[act];

  useEffect(() => {
    document.title = "Curiosity Led — board walkthrough";
    base44.analytics.track({ eventName: "explore_demo_view", properties: { entry: "direct" } });
    return () => {
      document.title = "Curiosity Led";
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    base44.analytics.track({
      eventName: "explore_demo_step",
      properties: { step: current?.id || "unknown" },
    });
  }, [act, current?.id]);

  const go = (next) => setAct(Math.max(0, Math.min(ACTS.length - 1, next)));

  return (
    <DemoChrome act={act} onAct={go} onPrev={() => go(act - 1)} onNext={() => go(act + 1)}>
      {current?.id === "hierarchy" && <ActHierarchy />}
      {current?.id === "frontline" && <ActFrontline onNext={() => go(2)} />}
      {current?.id === "upward" && <ActUpward />}
      {current?.id === "evidence" && <ActEvidence />}
      {current?.id === "milestones" && <ActMilestones />}
      {current?.id === "academy" && <ActAcademy />}

      {SHOW_SOURCES.has(current?.id) && <DataSourceStrip />}
    </DemoChrome>
  );
}
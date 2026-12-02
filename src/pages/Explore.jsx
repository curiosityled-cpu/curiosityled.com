import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { ROLES, STORIES } from "@/lib/exploreDemoData";
import RolePicker from "@/components/explore/RolePicker";
import DemoShell from "@/components/explore/DemoShell";
import HierarchyView from "@/components/explore/views/HierarchyView";
import CheckInView from "@/components/explore/views/CheckInView";
import TeamTodayView from "@/components/explore/views/TeamTodayView";
import RollupView from "@/components/explore/views/RollupView";
import EvidenceView from "@/components/explore/views/EvidenceView";
import RecognitionView from "@/components/explore/views/RecognitionView";
import AcademyView from "@/components/explore/views/AcademyView";
import PlannedView from "@/components/explore/views/PlannedView";

const VIEWS = {
  hierarchy: HierarchyView,
  checkin: CheckInView,
  team: TeamTodayView,
  rollup: RollupView,
  evidence: EvidenceView,
  recognition: RecognitionView,
  academy: AcademyView,
  planned: PlannedView,
};

/**
 * Explore — the public board demo.
 *
 * A visitor picks a seat, then follows a guided story inside a reproduction of
 * the working app. Every screen is built from the fictional data in
 * src/lib/exploreDemoData.js; nothing here reads or writes app records.
 */
export default function Explore() {
  const [roleId, setRoleId] = useState(null);
  const [step, setStep] = useState(0);

  const role = useMemo(() => ROLES.find((r) => r.id === roleId) || null, [roleId]);
  const story = role ? STORIES[role.id] : [];

  useEffect(() => {
    document.title = "Experience Curiosity Led — guided demo";
    base44.analytics.track({ eventName: "explore_demo_view", properties: { entry: "direct" } });
    return () => {
      document.title = "Curiosity Led";
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!role) return;
    base44.analytics.track({
      eventName: "explore_demo_step",
      properties: { role: role.id, step: story[step]?.id || "unknown" },
    });
  }, [role, step]);

  const pickRole = (id) => {
    setRoleId(id);
    setStep(0);
    base44.analytics.track({ eventName: "explore_demo_role", properties: { role: id } });
  };

  if (!role) return <RolePicker onPick={pickRole} />;

  const safeStep = Math.min(step, story.length - 1);
  const current = story[safeStep];
  const View = VIEWS[current.view] || HierarchyView;

  return (
    <DemoShell
      role={role}
      story={story}
      step={safeStep}
      onStep={(next) => setStep(Math.max(0, Math.min(story.length - 1, next)))}
      onSwitchRole={() => {
        setRoleId(null);
        setStep(0);
      }}
    >
      <View role={role} />
    </DemoShell>
  );
}
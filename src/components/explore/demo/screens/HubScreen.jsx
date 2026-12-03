import React, { useState } from "react";
import HubHeader from "@/components/explore/demo/screens/hub/HubHeader";
import HubPulseCards from "@/components/explore/demo/screens/hub/HubPulseCards";
import HubLifecycleBar from "@/components/explore/demo/screens/hub/HubLifecycleBar";
import HubExecutiveBriefing from "@/components/explore/demo/screens/hub/HubExecutiveBriefing";
import HubOrgHealth from "@/components/explore/demo/screens/hub/HubOrgHealth";
import HubWellbeing from "@/components/explore/demo/screens/hub/HubWellbeing";
import HubTrends from "@/components/explore/demo/screens/hub/HubTrends";
import { DEFAULT_STAGE, HUB_BY_STAGE } from "@/components/explore/demo/screens/hub/hubData";

/**
 * The Leadership Intelligence Hub, rebuilt from the live page: the same pulse
 * cards, lifecycle filter, executive briefing, wellbeing panel and privacy
 * floor. Choosing a lifecycle stage swaps the whole readout, so the visitor
 * watches the view re-prioritise rather than reading a static screenshot.
 */
export default function HubScreen({ activeAction, onAction, onInert }) {
  const [stage, setStage] = useState(DEFAULT_STAGE);
  const data = HUB_BY_STAGE[stage] || HUB_BY_STAGE[DEFAULT_STAGE];

  return (
    <div className="space-y-4">
      <HubHeader signals={data.signals} />
      <HubPulseCards data={data} />
      <HubLifecycleBar stage={stage} onStage={setStage} />
      <HubExecutiveBriefing
        data={data}
        activeAction={activeAction}
        onAction={onAction}
        onInert={onInert}
      />
      <HubOrgHealth data={data} />
      <HubWellbeing data={data} />
      <HubTrends data={data} />
    </div>
  );
}
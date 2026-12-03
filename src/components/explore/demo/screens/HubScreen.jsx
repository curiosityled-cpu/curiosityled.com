import React, { useState } from "react";
import { FileDown, FileText, RefreshCw } from "lucide-react";
import { STAGE_DATA, STAGE_LABEL } from "./hub/hubData";
import HubTopBar from "./hub/HubTopBar";
import HubScorecards from "./hub/HubScorecards";
import HubLifecycle from "./hub/HubLifecycle";
import HubBriefing from "./hub/HubBriefing";
import HubOrgHealth from "./hub/HubOrgHealth";
import HubWellbeing from "./hub/HubWellbeing";

/**
 * The Leadership Intelligence Hub, rebuilt from the live page: the same context
 * bar, scorecards, priority rail, lifecycle strip, executive briefing, health
 * split and wellbeing card. Selecting a lifecycle stage re-prioritises every
 * one of them, which is the point of the page.
 */
export default function HubScreen({ activeAction, onAction, onInert }) {
  const [stage, setStage] = useState("all");
  const [lens, setLens] = useState("enterprise");
  const data = STAGE_DATA[stage] || STAGE_DATA.all;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
            Leadership Intelligence Hub
          </h1>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">
            Analytics and strategic insights
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500">
            <RefreshCw className="h-4 w-4" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500">
            <FileText className="h-4 w-4" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500">
            <FileDown className="h-4 w-4" />
          </span>
        </div>
      </div>

      <HubTopBar confidence={data.confidence.pct} />
      <HubScorecards data={data} />
      <HubLifecycle
        stage={stage}
        onStage={setStage}
        lens={lens}
        onLens={setLens}
        activeAction={activeAction}
        onAction={onAction}
        onInert={onInert}
      />
      <HubBriefing briefing={data.briefing} stageLabel={STAGE_LABEL(stage)} />

      {lens === "enterprise" ? (
        <>
          <HubOrgHealth data={data} mode="enterprise" />
          <HubWellbeing data={data} />
        </>
      ) : (
        <HubOrgHealth data={data} mode={lens} />
      )}
    </div>
  );
}
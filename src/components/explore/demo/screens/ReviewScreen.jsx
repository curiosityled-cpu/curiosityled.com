import React from "react";
import { ArrowRight, ChevronLeft, ClipboardCheck, MessageSquare, Quote, TrendingUp } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import LeadSection from "@/components/lead/ui/LeadSection";
import ReviewStageTrack from "@/components/perform/ReviewStageTrack";
import DemoControl from "@/components/explore/demo/DemoControl";

const MANAGER_STAGES = [
  { id: "self", label: "Self reflection", state: "done", done: true },
  { id: "manager", label: "Manager review", state: "current", done: false },
  { id: "calibration", label: "Calibration", state: "upcoming", done: false },
  { id: "shared", label: "Shared with Marcus", state: "upcoming", done: false },
];

const PROBATION_STAGES = [
  { id: "week1", label: "Week one", state: "done", done: true },
  { id: "week4", label: "Week four check-in", state: "current", done: false },
  { id: "day60", label: "Day 60", state: "upcoming", done: false },
  { id: "day90", label: "Day 90 decision", state: "upcoming", done: false },
];

const MANAGER_EVIDENCE = [
  { label: "Load rated 4 or 5 on five of seven days", meta: "Daily check-ins" },
  { label: "“Two pickers short” three mornings running", meta: "Check-in notes" },
  { label: "Pick accuracy 96.4% against a 97% target", meta: "Operational KPI" },
];

const PROBATION_EVIDENCE = [
  { label: "Four of five week-one modules complete", meta: "Journey record" },
  { label: "Knowledge check passed first time", meta: "Module 3" },
  { label: "Load steady at 3 for the last six days", meta: "Daily check-ins" },
];

export default function ReviewScreen({ step, activeAction, onAction, onInert }) {
  const probation = step?.variant === "probation";

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500">
        <ChevronLeft className="h-3.5 w-3.5" />
        {probation ? "Development" : "Perform"}
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-gray-900">
            {probation ? "30-day check-in" : "Performance review"}
          </h1>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-gray-600">
            {probation
              ? "Ruby Adams · week four · induction record"
              : "Marcus Bell · H2 cycle · manager stage"}
          </p>
        </div>
        <span className="flex-shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
          {probation ? "Due this week" : "Due Friday"}
        </span>
      </div>

      <LeadCard>
        <ReviewStageTrack stages={probation ? PROBATION_STAGES : MANAGER_STAGES} />
      </LeadCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <LeadSection
          label={probation ? "What Ruby said" : "What Marcus wrote"}
          description={probation ? "Her own words, from the week-four form." : "His self-reflection, submitted Monday."}
        >
          <div className="space-y-3 px-5 py-4">
            {[
              probation
                ? "“Week three was the first time I felt ahead of the load instead of behind it.”"
                : "“I'm covering the late inbound most nights. It's the part of the job I didn't expect.”",
              probation
                ? "“I'd like more time on the pick sheet before the shift starts.”"
                : "“I don't want to drop the accuracy target. I want the staffing to match it.”",
            ].map((line) => (
              <div key={line} className="flex items-start gap-2">
                <Quote className="mt-0.5 h-3 w-3 flex-shrink-0 text-[var(--ld-muted)]" />
                <p className="text-[12.5px] leading-[1.55] text-[var(--ld-text)]">{line}</p>
              </div>
            ))}
          </div>
        </LeadSection>

        <LeadSection
          label="What the record shows"
          description="Check-ins, notes and KPIs — already in the system."
        >
          <div className="px-5 py-4">
            <ul className="space-y-3">
              {(probation ? PROBATION_EVIDENCE : MANAGER_EVIDENCE).map((item) => (
                <li key={item.label} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
                    <TrendingUp className="h-3 w-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-[1.45] text-[var(--ld-text)]">{item.label}</p>
                    <p className="text-[10.5px] text-[var(--ld-muted)]">{item.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </LeadSection>
      </div>

      <LeadSection
        label="Your summary"
        description="Shared with the person and kept on the record."
      >
        <div className="px-5 py-4">
          <p className="text-[13.5px] leading-[1.6] text-[var(--ld-text)]">
            {probation
              ? "Ruby is ahead of the induction plan: four of five modules complete, and the late-load check is passed. The thing to protect is her prep time before the shift — she is still reading the pick sheet after the line starts."
              : "Marcus is carrying a staffing gap that is not his to solve. He has held the accuracy target while covering the late inbound for three weeks. The goal for next cycle is narrower: protect one uninterrupted block for the pick-rate fix, and revisit the shift cover."}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ld-border)] pt-3">
            <div className="flex items-center gap-3 text-[11px] text-[var(--ld-muted)]">
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> 2 comments
              </span>
              <span className="inline-flex items-center gap-1">
                <ClipboardCheck className="h-3 w-3" /> Draft
              </span>
            </div>
            <DemoControl
              id="share-review"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0202ff] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0101dd]"
            >
              {probation ? "Share the check-in" : "Share with Marcus"}
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </div>
      </LeadSection>
    </div>
  );
}
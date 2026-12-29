/**
 * Missions are derived from the journey itself — never stored, never invented.
 * A mission only exists when the platform can already see the work it counts, so
 * nothing here claims a task was completed or verified somewhere else.
 */
import { groupStepsBySection, stepIsDone } from "@/lib/journeyProgress";

const KIND_ACTION = {
  resource: "Work through",
  course: "Finish the course",
  module: "Have the conversation",
  signal: "Complete the activity",
  experience: "Do",
};

const WEEK_MS = 7 * 86400000;

export function journeyMissions({
  journey,
  steps = [],
  progressMap = {},
  contentProgress = [],
  nextStep = null,
}) {
  const missions = [];

  if (nextStep) {
    missions.push({
      id: "next-step",
      title: `${KIND_ACTION[nextStep.kind] || "Open"}: ${nextStep.title}`,
      detail: "The next step you can open right now.",
      done: 0,
      total: 1,
      stepKey: nextStep.key,
    });
  }

  // The milestone the learner is actually inside — the first one still unfinished.
  const groups = groupStepsBySection(steps, journey?.sections);
  const current = groups.find(
    (group) => group.section && group.steps.some((step) => !stepIsDone(step, progressMap))
  );
  if (current) {
    const done = current.steps.filter((step) => stepIsDone(step, progressMap)).length;
    missions.push({
      id: `milestone:${current.section.key}`,
      title: `Finish ${String(current.section.label).toLowerCase()}`,
      detail: current.section.range
        ? `${current.section.range} · ${done} of ${current.steps.length} steps`
        : `${done} of ${current.steps.length} steps in this milestone`,
      done,
      total: current.steps.length,
      stepKey: null,
    });
  }

  // Steps actually finished in the last seven days, straight from the record.
  const cutoff = Date.now() - WEEK_MS;
  const thisWeek = contentProgress.filter(
    (row) =>
      row.status === "completed" &&
      row.completed_date &&
      new Date(row.completed_date).getTime() >= cutoff
  ).length;
  missions.push({
    id: "weekly",
    title: "Two steps this week",
    detail: "A steady pace beats a burst — anything above two still counts as done.",
    done: Math.min(thisWeek, 2),
    total: 2,
    stepKey: null,
  });

  return missions;
}
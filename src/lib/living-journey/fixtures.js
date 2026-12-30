/**
 * Synthetic journey fixtures for the Living Journey Design Lab.
 *
 * These are the supplied chapter fixtures, carried over as data: the six mock
 * section identifiers, every activity with its own stable step key, required vs
 * optional, the status each one has in that snapshot, and the resume
 * recommendation the source names.
 *
 * Nothing here is read from, or written to, a Journey, a JourneyEnrollment, a
 * LearnerProgress or any other live record. Counts and percentages are never
 * stored — they are derived from these records in `progress.js`.
 *
 * Presentation (titles, objectives, environments, zones) lives in
 * `presentation.js`; this module only says what each snapshot contains.
 */
import { chapterPresentation, fallbackPresentation, JOURNEY_KEY } from "./presentation";

/** The activity types the source uses, mapped to the app's existing vocabulary. */
const KIND_BY_TYPE = {
  course: "course",
  experience: "experience",
  conversation: "module",
  assessment: "signal",
  reflection: "resource",
};

const LOCKED_REASON = "Illustrative source gate: date or prerequisite not met.";

/**
 * Every activity the six snapshots share, in source order. A step's identity is
 * its own key — never its position — so the same activity appearing in several
 * snapshots stays one activity.
 */
const STEPS = [
  // First week
  { key: "example-week-1-step-01", section: "example-week-1", title: "Your first week on the unit", type: "course", required: true, zone: "orientation" },
  { key: "example-week-1-step-02", section: "example-week-1", title: "First one-to-one with Director of Nursing", type: "experience", required: true, zone: "director" },
  { key: "example-week-1-step-03", section: "example-week-1", title: "Unit orientation and clinical system access", type: "experience", required: true, zone: "operations" },
  { key: "example-week-1-step-04", section: "example-week-1", title: "AONL Thought Leader Talks", type: "course", required: true, zone: "reflection" },
  { key: "example-week-1-step-05", section: "example-week-1", title: "Conversation before changing anything", type: "conversation", required: true, zone: "reflection" },
  { key: "example-week-1-step-06", section: "example-week-1", title: "Licensure, mandatory training and validation", type: "experience", required: true, zone: "operations" },
  { key: "example-week-1-step-07", section: "example-week-1", title: "Listen-only one-to-ones with direct reports", type: "experience", required: true, zone: "team" },
  { key: "example-week-1-step-08", section: "example-week-1", title: "AONL Nurse Leader Core Competencies", type: "course", required: true, zone: "reflection" },
  { key: "example-week-1-step-09", section: "example-week-1", title: "First week knowledge check", type: "assessment", required: true, zone: "reflection" },
  { key: "example-week-1-step-10", section: "example-week-1", title: "Reading the room before the shift starts", type: "course", required: false, zone: "team" },

  // Day 30
  { key: "example-day-30-step-01", section: "example-day-30", title: "Complete a staffing and skill-mix baseline", type: "experience", required: true, zone: "staffing" },
  { key: "example-day-30-step-02", section: "example-day-30", title: "One-to-one cadence running with every direct report", type: "experience", required: true, zone: "cadence" },
  { key: "example-day-30-step-03", section: "example-day-30", title: "Meet physicians and service-line partners", type: "experience", required: true, zone: "partners" },
  { key: "example-day-30-step-04", section: "example-day-30", title: "Load, recovery and the shape of a week", type: "course", required: true, zone: "recovery" },

  // Day 60
  { key: "example-day-60-step-01", section: "example-day-60", title: "Identify an improvement opportunity", type: "experience", required: true, zone: "staffing" },
  { key: "example-day-60-step-02", section: "example-day-60", title: "Review team priorities", type: "conversation", required: true, zone: "cadence" },
  { key: "example-day-60-step-03", section: "example-day-60", title: "Align on stakeholder decision", type: "experience", required: true, zone: "partners" },
  { key: "example-day-60-step-04", section: "example-day-60", title: "Reflect on a managerial decision", type: "reflection", required: true, zone: "recovery" },

  // Day 90
  { key: "example-day-90-step-01", section: "example-day-90", title: "Practice a difficult conversation", type: "conversation", required: true, zone: "director" },
  { key: "example-day-90-step-02", section: "example-day-90", title: "Hold a performance check-in", type: "experience", required: true, zone: "team" },
  { key: "example-day-90-step-03", section: "example-day-90", title: "Review team operating routines", type: "experience", required: true, zone: "operations" },
  { key: "example-day-90-step-04", section: "example-day-90", title: "Reflect on coaching practice", type: "reflection", required: true, zone: "reflection" },

  // Day 180
  { key: "example-day-180-step-01", section: "example-day-180", title: "Map cross-functional stakeholders", type: "experience", required: true, zone: "partners" },
  { key: "example-day-180-step-02", section: "example-day-180", title: "Review resource allocation", type: "experience", required: true, zone: "staffing" },
  { key: "example-day-180-step-03", section: "example-day-180", title: "Facilitate a collaboration session", type: "experience", required: true, zone: "cadence" },
  { key: "example-day-180-step-04", section: "example-day-180", title: "Capture a leadership lesson", type: "reflection", required: true, zone: "recovery" },

  // Day 365
  { key: "example-day-365-step-01", section: "example-day-365", title: "Review leadership evidence", type: "reflection", required: true, zone: "reflection" },
  { key: "example-day-365-step-02", section: "example-day-365", title: "Define next development priorities", type: "experience", required: true, zone: "director" },

  // Unsectioned snapshot — a single step with no section of its own
  { key: "mock-ungrouped-01", section: "virtual-fallback", title: "Example ungrouped activity", type: "experience", required: true, zone: null },
];

/**
 * The six supplied snapshots. `completed` and `available` list step keys; every
 * other step in an open section is locked, and every step in a locked section is
 * locked. A locked section still permits a read-only preview.
 */
const SNAPSHOTS = [
  {
    id: "early",
    primary: true,
    group: "primary",
    name: "Early sequential",
    scenario: "Primary · early",
    demonstrates:
      "1 of 27 required. First week open at 1 of 9; every later chapter locked, with a permitted read-only preview.",
    durationLabel: "6 milestone sections",
    recommendedSectionKey: "example-week-1",
    nextStepKey: "example-week-1-step-02",
    completed: ["example-week-1-step-01"],
    available: ["example-week-1-step-02"],
    sections: [
      { key: "example-week-1" },
      { key: "example-day-30", locked: true },
      { key: "example-day-60", locked: true },
      { key: "example-day-90", locked: true },
      { key: "example-day-180", locked: true },
      { key: "example-day-365", locked: true },
    ],
  },
  {
    id: "later",
    group: "primary",
    name: "Later sequential",
    scenario: "Primary · later",
    demonstrates:
      "11 of 27 required (41%). First week closed at 9 of 9 with one optional activity still open; Day 30 at 2 of 4 and recommended; later chapters locked.",
    durationLabel: "6 milestone sections",
    recommendedSectionKey: "example-day-30",
    nextStepKey: "example-day-30-step-03",
    completed: [
      "example-week-1-step-01",
      "example-week-1-step-02",
      "example-week-1-step-03",
      "example-week-1-step-04",
      "example-week-1-step-05",
      "example-week-1-step-06",
      "example-week-1-step-07",
      "example-week-1-step-08",
      "example-week-1-step-09",
      "example-day-30-step-01",
      "example-day-30-step-02",
    ],
    available: ["example-week-1-step-10", "example-day-30-step-03"],
    sections: [
      { key: "example-week-1" },
      { key: "example-day-30" },
      { key: "example-day-60", locked: true },
      { key: "example-day-90", locked: true },
      { key: "example-day-180", locked: true },
      { key: "example-day-365", locked: true },
    ],
  },
  {
    id: "parallel",
    group: "alternate",
    name: "Parallel",
    scenario: "Alternate · parallel",
    demonstrates:
      "Two chapters open at once. Availability comes from each chapter's own gate, never from its position, and the recommendation is separate from both.",
    durationLabel: "6 milestone sections · two open",
    recommendedSectionKey: "example-day-30",
    nextStepKey: "example-day-30-step-02",
    completed: ["example-week-1-step-01", "example-day-30-step-01"],
    available: [
      "example-week-1-step-02",
      "example-week-1-step-04",
      "example-day-30-step-02",
      "example-day-30-step-03",
    ],
    sections: [
      { key: "example-week-1" },
      { key: "example-day-30" },
      { key: "example-day-60", locked: true },
      { key: "example-day-90", locked: true },
      { key: "example-day-180", locked: true },
      { key: "example-day-365", locked: true },
    ],
  },
  {
    id: "single",
    group: "alternate",
    name: "Single section",
    scenario: "Alternate · single section",
    demonstrates:
      "One real section and nothing to unlock: the smallest valid shape, with no invented extra chapters.",
    durationLabel: "1 milestone section",
    recommendedSectionKey: "example-week-1",
    nextStepKey: "example-week-1-step-02",
    completed: ["example-week-1-step-01"],
    available: ["example-week-1-step-02"],
    sections: [{ key: "example-week-1" }],
  },
  {
    id: "empty",
    group: "alternate",
    name: "Empty section",
    scenario: "Alternate · empty",
    demonstrates:
      "A section with no activities configured. Shown honestly as empty: no percentage, no completion, no award.",
    durationLabel: "1 milestone section · no activities",
    recommendedSectionKey: null,
    nextStepKey: null,
    noSteps: true,
    completed: [],
    available: [],
    sections: [
      {
        key: "example-week-1",
        emptyNote:
          "This milestone has no activities configured in the fixture. It is shown as empty rather than treated as complete, and nothing has been awarded.",
      },
    ],
  },
  {
    id: "ungrouped",
    group: "alternate",
    name: "Unsectioned",
    scenario: "Alternate · unsectioned",
    demonstrates:
      "No milestone sections at all: one virtual list-fallback chapter, list mode only, and no persisted section invented for it.",
    durationLabel: "No milestone sections",
    recommendedSectionKey: "virtual-fallback",
    nextStepKey: "mock-ungrouped-01",
    completed: [],
    available: ["mock-ungrouped-01"],
    sections: [{ key: "virtual-fallback", label: "Journey steps", virtual: true }],
  },
];

function buildChapters(snapshot) {
  return snapshot.sections.map((section) => {
    const presentation =
      chapterPresentation(section.key) || fallbackPresentation(section.key, section.label);
    // The empty snapshot is an existing section with nothing in it — not a section
    // whose activities were filtered out of view.
    const steps = snapshot.noSteps ? [] : STEPS.filter((step) => step.section === section.key);

    const missions = steps.map((step) => {
      const completed = snapshot.completed.includes(step.key);
      const open = !section.locked && snapshot.available.includes(step.key);
      return {
        key: step.key,
        title: step.title,
        kind: KIND_BY_TYPE[step.type] || "resource",
        required: step.required,
        zoneId: step.zone || null,
        // Locked is a source fact: a chapter gate, or the step's own gate.
        locked: !completed && !open,
        content: {},
      };
    });

    return {
      key: section.key,
      virtual: !!section.virtual,
      label: presentation.displayTitle,
      sourceLabel: presentation.sourceLabel,
      range: presentation.sourceLabel,
      objective: presentation.objective,
      debriefPrompt: presentation.optionalDebriefPrompt,
      worldId: presentation.worldId,
      scenarioWorldId: presentation.scenarioWorldId,
      locked: !!section.locked,
      gateReason: section.locked ? LOCKED_REASON : null,
      emptyNote: section.emptyNote || null,
      briefing: presentation.entryBriefing
        ? { title: presentation.displayTitle, body: presentation.entryBriefing }
        : null,
      recap: { title: presentation.displayTitle },
      // One place in the world per configured zone, carrying that zone's steps.
      // A section with no activities has no pins: a place that holds nothing is
      // not shown as a place.
      hotspots:
        steps.length === 0
          ? []
          : presentation.zones.map((zone) => ({
              id: `${section.key}-${zone.id}`,
              label: zone.label,
              x: zone.x,
              y: zone.y,
              stepKeys: zone.stepKeys,
              missionKey: zone.stepKeys.find((key) => steps.some((step) => step.key === key)) || null,
            })),
      missions,
    };
  });
}

export const FIXTURES = SNAPSHOTS.map((snapshot) => ({
  id: snapshot.id,
  primary: !!snapshot.primary,
  group: snapshot.group,
  name: snapshot.name,
  scenario: snapshot.scenario,
  demonstrates: snapshot.demonstrates,
  journeyKey: JOURNEY_KEY,
  journey: {
    title: "First Year as a Nurse Manager",
    objective: "A synthetic first year for a newly appointed nurse manager, in six milestones.",
    audience: "Synthetic fixture · not live learner data",
    durationLabel: snapshot.durationLabel,
  },
  recommendedSectionKey: snapshot.recommendedSectionKey,
  nextStepKey: snapshot.nextStepKey,
  chapters: buildChapters(snapshot),
  // Mock state is keyed by chapter + step, so one activity stays one activity
  // wherever it appears in the journey.
  seeded: snapshot.completed.map((key) => {
    const step = STEPS.find((s) => s.key === key);
    return `${step ? step.section : snapshot.sections[0].key}/${key}`;
  }),
}));

export const primaryFixture = () => FIXTURES.find((f) => f.primary) || FIXTURES[0];

export const fixtureById = (id) => FIXTURES.find((f) => f.id === id) || primaryFixture();
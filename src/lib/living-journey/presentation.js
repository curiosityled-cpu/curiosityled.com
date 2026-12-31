/**
 * Presentation configuration for the Living Journey Design Lab.
 *
 * This is the supplied synthetic presentation reference, carried over as-is:
 * chapter source keys, display titles, objectives, environment assignments,
 * entry briefings, optional debrief prompts, hotspot zones and the step-to-zone
 * mapping. It is presentation only — it holds no status, gate, progress or award,
 * and nothing here is written to a record.
 *
 * Hotspot coordinates are percentages of the artwork's own rendered bounds, which
 * `WorldArt` keeps at the image's aspect ratio, so a pin stays on the place it
 * names at every width. They were recalibrated against the three original images
 * rather than carried over from the earlier substitute artwork; the source
 * normalized values are kept beside each one for traceability.
 */

export const JOURNEY_KEY = "example-nurse-manager-year";

/** Which original image a chapter stands in, and which one frames its theater. */
export const WORLD_IDS = {
  NURSE_UNIT: "nursing_unit",
  NURSE_OPERATIONS: "nursing_operations",
  LEADERSHIP_CONVERSATION: "leadership_conversation",
};

export const PRESENTATION = {
  version: 2,
  journeyKey: JOURNEY_KEY,
  defaultView: "chapter",
  fallbackView: "list",
  // Presentation only: which Living World overview the journey opens in. It is a
  // Design Lab choice, not a stored setting, and never affects a chapter's gate.
  overviewThemeId: "care-ecosystem",

  chapters: [
    {
      sourceSectionKey: "example-week-1",
      order: 1,
      // A place in the overview world. Unknown to a theme, it falls back to the
      // next free region — never to a duplicated one.
      destinationSlot: "reception",
      sourceLabel: "First week",
      displayTitle: "The Foundation",
      objective: "Build relationships, understand expectations and orient to the unit.",
      entryBriefing: "Build relationships, understand expectations and orient to the unit.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_UNIT,
      // Scenario imagery only — the leadership-conversation image frames the
      // Decision Theater, it is not a navigable world.
      scenarioWorldId: WORLD_IDS.LEADERSHIP_CONVERSATION,
      fallbackView: "list",
      zones: [
        // source 0.33 / 0.22 → executive office, top-left of the unit artwork
        { id: "director", label: "Director office", x: 21, y: 20, sourceX: 0.33, sourceY: 0.22, stepKeys: ["example-week-1-step-02"] },
        // source 0.80 / 0.24 → boardroom, top-right
        { id: "team", label: "Team huddle", x: 77, y: 18, sourceX: 0.8, sourceY: 0.24, stepKeys: ["example-week-1-step-07", "example-week-1-step-10"] },
        // source 0.23 / 0.48 → reception desk, left-middle
        { id: "orientation", label: "Orientation", x: 27, y: 53, sourceX: 0.23, sourceY: 0.48, stepKeys: ["example-week-1-step-01"] },
        // source 0.79 / 0.48 → open workstations, mid-right
        { id: "operations", label: "Operations", x: 71, y: 49, sourceX: 0.79, sourceY: 0.48, stepKeys: ["example-week-1-step-03", "example-week-1-step-06"] },
        // source 0.63 / 0.76 → lounge, bottom-right
        { id: "reflection", label: "Reflection", x: 75, y: 79, sourceX: 0.63, sourceY: 0.76, stepKeys: ["example-week-1-step-04", "example-week-1-step-05", "example-week-1-step-08", "example-week-1-step-09"] },
      ],
    },
    {
      sourceSectionKey: "example-day-30",
      order: 2,
      destinationSlot: "station",
      sourceLabel: "Day 30",
      displayTitle: "Finding Your Rhythm",
      objective: "Establish staffing rhythms, team routines and service-line relationships.",
      entryBriefing: "Establish staffing rhythms, team routines and service-line relationships.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_OPERATIONS,
      scenarioWorldId: null,
      fallbackView: "list",
      zones: [
        // source 0.28 / 0.56 → the row of workstations, middle-left
        { id: "staffing", label: "Staffing", x: 30, y: 46, sourceX: 0.28, sourceY: 0.56, stepKeys: ["example-day-30-step-01"] },
        // source 0.32 / 0.25 → meeting lounge, top-left
        { id: "cadence", label: "Team cadence", x: 20, y: 19, sourceX: 0.32, sourceY: 0.25, stepKeys: ["example-day-30-step-02"] },
        // source 0.76 / 0.26 → conference room, top-right
        { id: "partners", label: "Service-line partners", x: 77, y: 18, sourceX: 0.76, sourceY: 0.26, stepKeys: ["example-day-30-step-03"] },
        // source 0.81 / 0.69 → consultation room, bottom-right
        { id: "recovery", label: "Reflection and recovery", x: 76, y: 76, sourceX: 0.81, sourceY: 0.69, stepKeys: ["example-day-30-step-04"] },
      ],
    },
    {
      sourceSectionKey: "example-day-60",
      order: 3,
      destinationSlot: "consult",
      sourceLabel: "Day 60",
      displayTitle: "Taking Ownership",
      objective: "Use operational insight to prioritize improvement and clarify next actions.",
      entryBriefing: "Use operational insight to prioritize improvement and clarify next actions.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_OPERATIONS,
      scenarioWorldId: null,
      fallbackView: "list",
      zones: [
        { id: "staffing", label: "Staffing", x: 30, y: 46, sourceX: 0.28, sourceY: 0.56, stepKeys: ["example-day-60-step-01"] },
        { id: "cadence", label: "Team cadence", x: 20, y: 19, sourceX: 0.32, sourceY: 0.25, stepKeys: ["example-day-60-step-02"] },
        { id: "partners", label: "Service-line partners", x: 77, y: 18, sourceX: 0.76, sourceY: 0.26, stepKeys: ["example-day-60-step-03"] },
        { id: "recovery", label: "Reflection and recovery", x: 76, y: 76, sourceX: 0.81, sourceY: 0.69, stepKeys: ["example-day-60-step-04"] },
      ],
    },
    {
      sourceSectionKey: "example-day-90",
      order: 4,
      destinationSlot: "ward",
      sourceLabel: "Day 90",
      displayTitle: "Leading with Confidence",
      objective: "Practice accountability, performance coaching and sound conversations.",
      entryBriefing: "Practice accountability, performance coaching and sound conversations.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_UNIT,
      scenarioWorldId: WORLD_IDS.LEADERSHIP_CONVERSATION,
      fallbackView: "list",
      zones: [
        { id: "director", label: "Director office", x: 21, y: 20, sourceX: 0.33, sourceY: 0.22, stepKeys: ["example-day-90-step-01"] },
        { id: "team", label: "Team huddle", x: 77, y: 18, sourceX: 0.8, sourceY: 0.24, stepKeys: ["example-day-90-step-02"] },
        { id: "operations", label: "Operations", x: 71, y: 49, sourceX: 0.79, sourceY: 0.48, stepKeys: ["example-day-90-step-03"] },
        { id: "reflection", label: "Reflection", x: 75, y: 79, sourceX: 0.63, sourceY: 0.76, stepKeys: ["example-day-90-step-04"] },
      ],
    },
    {
      sourceSectionKey: "example-day-180",
      order: 5,
      destinationSlot: "imaging",
      sourceLabel: "Day 180",
      displayTitle: "Expanding Your Influence",
      objective: "Collaborate across functions and expand your organizational influence.",
      entryBriefing: "Collaborate across functions and expand your organizational influence.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_OPERATIONS,
      scenarioWorldId: null,
      fallbackView: "list",
      zones: [
        { id: "staffing", label: "Staffing", x: 30, y: 46, sourceX: 0.28, sourceY: 0.56, stepKeys: ["example-day-180-step-02"] },
        { id: "cadence", label: "Team cadence", x: 20, y: 19, sourceX: 0.32, sourceY: 0.25, stepKeys: ["example-day-180-step-03"] },
        { id: "partners", label: "Service-line partners", x: 77, y: 18, sourceX: 0.76, sourceY: 0.26, stepKeys: ["example-day-180-step-01"] },
        { id: "recovery", label: "Reflection and recovery", x: 76, y: 76, sourceX: 0.81, sourceY: 0.69, stepKeys: ["example-day-180-step-04"] },
      ],
    },
    {
      sourceSectionKey: "example-day-365",
      order: 6,
      destinationSlot: "theatre",
      sourceLabel: "Day 365",
      displayTitle: "The Next Horizon",
      objective: "Review evidence, reflect on growth and identify your next horizon.",
      entryBriefing: "Review evidence, reflect on growth and identify your next horizon.",
      optionalDebriefPrompt: "What changed in how you lead, and what will you do next?",
      worldId: WORLD_IDS.NURSE_UNIT,
      scenarioWorldId: null,
      fallbackView: "list",
      zones: [
        { id: "director", label: "Director office", x: 21, y: 20, sourceX: 0.33, sourceY: 0.22, stepKeys: ["example-day-365-step-02"] },
        { id: "reflection", label: "Reflection", x: 75, y: 79, sourceX: 0.63, sourceY: 0.76, stepKeys: ["example-day-365-step-01"] },
      ],
    },
  ],
};

const BY_KEY = new Map(PRESENTATION.chapters.map((c) => [c.sourceSectionKey, c]));

export const chapterPresentation = (sourceSectionKey) => BY_KEY.get(sourceSectionKey) || null;

/** The presentation used when a section has no configured entry of its own. */
export const fallbackPresentation = (sourceSectionKey, label) => ({
  sourceSectionKey,
  order: 99,
  sourceLabel: label || "Unsectioned",
  displayTitle: label || "Journey steps",
  objective: "",
  entryBriefing: "",
  optionalDebriefPrompt: null,
  worldId: null,
  scenarioWorldId: null,
  fallbackView: "list",
  zones: [],
});
/**
 * Sample data for the living-journey preview.
 *
 * Everything here is written for the prototype. It is shaped like a real
 * journey — the same section keys, the same step kinds, the same counting rule —
 * but it is not a record, it is not read from the database, and no part of the
 * preview writes anything back. The role worlds are original art used as
 * atmosphere only: every status shown comes from the step list beside it.
 */

export const SCENES = {
  nurseUnit: {
    url: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/d3b9a111855d1514d68f9e0a9586e198_generated_image.png",
    alt: "A quiet hospital ward corridor at shift handover in early morning light",
  },
  freightFloor: {
    url: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/9431d6ea90e36952b786901b153269f6_generated_image.png",
    alt: "A freight loading dock and dispatch desk at dawn",
  },
  conversation: {
    url: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/740df053087dabb59132dcfae9079d31_generated_image.png",
    alt: "Two people in a quiet one-to-one conversation across a light wood table",
  },
};

const step = (kind, title, subtitle, status, extra = {}) => ({
  kind,
  title,
  subtitle,
  status,
  ...extra,
});

export const JOURNEY_FIXTURES = [
  {
    key: "healthco-nurse-manager",
    tenant: "HealthCo",
    roleWorld: "Nurse unit",
    title: "First year as a nurse manager",
    description:
      "A twelve-month journey for a nurse manager new to the role, built around the first week and days 30, 60, 90, 180 and 365.",
    chapters: [
      {
        key: "week1",
        label: "First week",
        range: "Days 1–7",
        scene: "nurseUnit",
        summary:
          "A short course, the first one-to-one with your director, the access the employer owns, a guided conversation and the listening round.",
        entry:
          "This week is about arriving well. Nothing here asks you to change the unit yet — it asks you to understand it, and to be understood.",
        recap:
          "You closed your first week with a booked director conversation, confirmed access, every direct report met, and a knowledge check behind you.",
        earned: { title: "First week closed", detail: "A record of the week's steps, held in your development record." },
        hotspots: [
          { stepKey: "course:onboarding", x: 24, y: 56, label: "Short course" },
          { stepKey: "experience:0", x: 60, y: 42, label: "Director one-to-one" },
          { stepKey: "module:conversation", x: 45, y: 70, label: "Guided conversation" },
          { stepKey: "signal:check", x: 79, y: 60, label: "Knowledge check" },
        ],
        steps: [
          step("course", "Your first week on the unit", "Curiosity Led course · 20 minutes", "done"),
          step("experience", "First one-to-one with the Director of Nursing", "Employer-owned meeting", "done"),
          step("resource", "Unit orientation and clinical system access", "Employer-owned checklist", "done"),
          step("resource", "AONL Thought Leader Talks", "External read · opens outside Curiosity Led", "done"),
          step("module", "The conversation you have before you change anything", "Guided conversation", "done"),
          step("experience", "Listen-only one-to-ones with every direct report", "Practice in your unit", "done"),
          step("signal", "First week knowledge check", "Knowledge check · 6 questions", "done"),
        ],
      },
      {
        key: "d30",
        label: "Day 30",
        range: "Days 8–30",
        scene: "nurseUnit",
        summary:
          "The manager owns the basics: a staffing baseline, a one-to-one cadence, and the relationships the role depends on.",
        entry:
          "You are past the introductions. This month is where the unit starts to feel whether you are steady — so the work is rhythm, not reinvention.",
        theater: {
          prompt:
            "Two nurses ask to move off nights in the same week, and the rota is already tight. What do you do first?",
          note: "A decision to rehearse, not a record. Nothing you choose here is saved or scored.",
          options: [
            {
              label: "Hold both requests until the staffing baseline is done",
              consequence:
                "Nothing changes yet, and you learn what the baseline actually shows. The risk is that silence reads as refusal.",
            },
            {
              label: "Grant one and explain the trade to the other in person",
              consequence:
                "The unit sees a decision made with reasons. It costs you a hard conversation this week, which is cheaper than one later.",
            },
            {
              label: "Ask the director to decide",
              consequence:
                "The request leaves your desk and comes back with your authority attached to someone else's judgement.",
            },
          ],
        },
        hotspots: [
          { stepKey: "resource:staffing", x: 28, y: 58, label: "Staffing baseline" },
          { stepKey: "experience:2", x: 57, y: 45, label: "One-to-one cadence" },
          { stepKey: "resource:competencies", x: 76, y: 64, label: "Core competencies" },
        ],
        steps: [
          step("resource", "Staffing baseline before the rota lands", "Employer-owned analysis", "done"),
          step("experience", "A one-to-one cadence with every direct report", "Practice in your unit", "open"),
          step("resource", "AONL Nurse Leader Core Competencies", "External read · opens outside Curiosity Led", "open"),
          step("signal", "Unit pulse check", "Pulse · opens once the one-to-ones are held", "locked", {
            lockedReason: "Opens after your one-to-one cadence is in place.",
          }),
        ],
      },
      {
        key: "d60",
        label: "Day 60",
        range: "Days 31–60",
        scene: "conversation",
        summary: "One hard conversation, held properly, and the first change you make on purpose.",
        entry:
          "By now you have seen the unit's real pattern. This chapter is about the one change worth making and the conversation that has to come first.",
        theater: {
          prompt:
            "A long-serving nurse is quietly undermining a new starter in front of patients. You have the evidence. What comes first?",
          note: "A rehearsal only. Nothing is recorded against either person.",
          options: [
            {
              label: "A private conversation with the long-serving nurse, before anything is documented",
              consequence:
                "Most people can hear a concern once. Documenting first often turns a fixable behaviour into a formal matter.",
            },
            {
              label: "Document it and start a performance process",
              consequence:
                "Protective, and defensible — but it commits you to a process before you know whether the behaviour is fixable.",
            },
            {
              label: "Move the new starter's shifts",
              consequence:
                "The symptom disappears and the cause stays, now with a message about who the unit protects.",
            },
          ],
        },
        hotspots: [
          { stepKey: "module:hard-conversation", x: 42, y: 52, label: "Hard conversation" },
          { stepKey: "course:change", x: 68, y: 40, label: "Leading a change" },
        ],
        steps: [
          step("module", "The conversation you have been putting off", "Guided conversation", "locked", {
            lockedReason: "Opens when the one-to-one cadence is complete.",
          }),
          step("course", "Leading a change on a live unit", "Curiosity Led course · 35 minutes", "locked"),
          step("experience", "Your first deliberate change, with the team", "Practice in your unit", "locked"),
        ],
      },
      {
        key: "d90",
        label: "Day 90",
        range: "Days 61–90",
        scene: "nurseUnit",
        summary: "The quarter's honest review: what you have actually changed, and what you have only intended to.",
        entry:
          "Ninety days is long enough to be measured on evidence rather than effort. This chapter asks for the evidence.",
        hotspots: [{ stepKey: "signal:quarter", x: 50, y: 58, label: "Quarter review" }],
        steps: [
          step("signal", "Ninety-day review with your director", "Assessment", "locked"),
          step("resource", "Your unit's quality and safety indicators", "Employer-owned data", "locked"),
          step("module", "What you would do differently", "Guided conversation", "locked"),
        ],
      },
      {
        key: "d180",
        label: "Day 180",
        range: "Months 4–6",
        scene: "conversation",
        summary: "Building the bench: who is ready for more, and who needs something different.",
        entry: "Half a year in, the unit's capability is the work — not your own.",
        hotspots: [{ stepKey: "course:bench", x: 55, y: 50, label: "Building the bench" }],
        steps: [
          step("course", "Building a bench on a stretched unit", "Curiosity Led course · 30 minutes", "locked"),
          step("experience", "A development conversation with each rising nurse", "Practice in your unit", "locked"),
        ],
      },
      {
        key: "d365",
        label: "Day 365",
        range: "Months 7–12",
        scene: "nurseUnit",
        summary: "A year of accountability, reviewed against the unit's own measures.",
        entry: "The year closes with the unit's evidence, not with a certificate alone.",
        hotspots: [{ stepKey: "signal:year", x: 60, y: 55, label: "Year review" }],
        steps: [
          step("signal", "Twelve-month review", "Assessment", "locked"),
          step("module", "The manager you have become", "Guided conversation", "locked"),
        ],
      },
    ],
  },
  {
    key: "summit-operations-manager",
    tenant: "Summit Freight",
    roleWorld: "Operations floor",
    title: "First year as an operations manager",
    description:
      "A twelve-month journey for an operations manager new to a live freight floor, built around the first week and days 30, 60, 90, 180 and 365.",
    chapters: [
      {
        key: "week1",
        label: "First week",
        range: "Days 1–7",
        scene: "freightFloor",
        summary:
          "The floor's rhythm, the dispatch desk, and the first shift you run without someone standing behind you.",
        entry:
          "A freight floor keeps moving whether or not you are ready. This week is about learning its rhythm before you change it.",
        hotspots: [
          { stepKey: "course:floor", x: 30, y: 52, label: "How the floor runs" },
          { stepKey: "experience:0", x: 62, y: 62, label: "Shadow a shift" },
          { stepKey: "signal:floor-check", x: 76, y: 40, label: "Floor check" },
        ],
        steps: [
          step("course", "How the floor actually runs", "Curiosity Led course · 25 minutes", "done"),
          step("experience", "Shadow a full shift, both ends of the day", "Practice on the floor", "open"),
          step("resource", "Site safety and load compliance essentials", "Employer-owned checklist", "open"),
          step("signal", "Floor readiness check", "Knowledge check · 5 questions", "locked", {
            lockedReason: "Opens after the shift shadow is recorded.",
          }),
        ],
      },
      {
        key: "d30",
        label: "Day 30",
        range: "Days 8–30",
        scene: "freightFloor",
        summary: "The dispatch desk, the driver relationships, and the first rota you own.",
        entry: "Thirty days in, the rota is the clearest statement of what you value.",
        hotspots: [{ stepKey: "module:dispatch", x: 44, y: 50, label: "Dispatch conversation" }],
        steps: [
          step("module", "The dispatch desk you inherited", "Guided conversation", "locked"),
          step("experience", "Your first rota, published and explained", "Practice on the floor", "locked"),
          step("resource", "Peak-season planning guidance", "External read", "locked"),
        ],
      },
      {
        key: "d60",
        label: "Day 60",
        range: "Days 31–60",
        scene: "conversation",
        summary: "One performance conversation on a floor where everyone can hear it.",
        entry: "On a floor, a private conversation is never really private. This chapter is about that.",
        theater: {
          prompt:
            "A loader is consistently slow at the bay, and the team has started covering for him. What do you do first?",
          note: "A rehearsal only. Nothing is recorded against anyone.",
          options: [
            {
              label: "Ask him what is actually happening before you judge the pace",
              consequence:
                "The covering may be a kindness, not a complaint. Asking first usually costs ten minutes and saves a month.",
            },
            {
              label: "Address the pace directly in the morning huddle",
              consequence: "Fast and public. It also teaches the team that mistakes are handled in front of everyone.",
            },
            {
              label: "Speak to the team about covering for each other",
              consequence: "Treats the symptom. The loader still cannot meet the bay and now knows nobody said so.",
            },
          ],
        },
        hotspots: [{ stepKey: "course:performance", x: 52, y: 54, label: "Performance on the floor" }],
        steps: [
          step("course", "Performance conversations on a live floor", "Curiosity Led course · 30 minutes", "locked"),
          step("experience", "One performance conversation, held privately", "Practice on the floor", "locked"),
        ],
      },
      {
        key: "d90",
        label: "Day 90",
        range: "Days 61–90",
        scene: "freightFloor",
        summary: "The quarter's numbers, and the two you would defend to the regional manager.",
        entry: "Ninety days is where the floor decides whether your numbers are yours or inherited.",
        hotspots: [{ stepKey: "signal:quarter", x: 58, y: 58, label: "Quarter review" }],
        steps: [
          step("signal", "Ninety-day review with the regional manager", "Assessment", "locked"),
          step("resource", "Cost per load and on-time indicators", "Employer-owned data", "locked"),
        ],
      },
      {
        key: "d180",
        label: "Day 180",
        range: "Months 4–6",
        scene: "conversation",
        summary: "Who runs the floor when you are not on it.",
        entry: "Half a year in, the measure is what happens on your day off.",
        hotspots: [{ stepKey: "module:deputies", x: 48, y: 52, label: "Building deputies" }],
        steps: [
          step("module", "Building deputies you trust", "Guided conversation", "locked"),
          step("course", "Delegation without drift", "Curiosity Led course · 25 minutes", "locked"),
        ],
      },
      {
        key: "d365",
        label: "Day 365",
        range: "Months 7–12",
        scene: "freightFloor",
        summary: "A year of the floor's own measures.",
        entry: "The year closes against the floor's evidence.",
        hotspots: [{ stepKey: "signal:year", x: 55, y: 50, label: "Year review" }],
        steps: [
          step("signal", "Twelve-month review", "Assessment", "locked"),
          step("experience", "Hand over a floor that runs without you", "Practice on the floor", "locked"),
        ],
      },
    ],
  },
];

/**
 * Step keys, in the same shape the live engine writes them. Kept beside the
 * content rather than inside it so the fixture stays readable — and so the
 * preview addresses steps the way a presentation mapping would have to.
 */
const STEP_KEYS = {
  "healthco-nurse-manager": {
    week1: [
      "course:onboarding",
      "experience:0",
      "resource:orientation",
      "resource:talks",
      "module:conversation",
      "experience:1",
      "signal:check",
    ],
    d30: ["resource:staffing", "experience:2", "resource:competencies", "signal:pulse"],
    d60: ["module:hard-conversation", "course:change", "experience:3"],
    d90: ["signal:quarter", "resource:indicators", "module:different"],
    d180: ["course:bench", "experience:4"],
    d365: ["signal:year", "module:become"],
  },
  "summit-operations-manager": {
    week1: ["course:floor", "experience:0", "resource:safety", "signal:floor-check"],
    d30: ["module:dispatch", "experience:1", "resource:peak"],
    d60: ["course:performance", "experience:2"],
    d90: ["signal:quarter", "resource:cost"],
    d180: ["module:deputies", "course:delegation"],
    d365: ["signal:year", "experience:3"],
  },
};

JOURNEY_FIXTURES.forEach((journey) => {
  journey.chapters.forEach((chapter) => {
    const keys = STEP_KEYS[journey.key]?.[chapter.key] || [];
    chapter.steps.forEach((entry, index) => {
      entry.key = keys[index] || `${entry.kind}:${index}`;
    });
  });
});

export const findJourneyFixture = (journeyKey) =>
  JOURNEY_FIXTURES.find((journey) => journey.key === journeyKey) || null;

/** The shelves the preview home shows, all from the same sample set. */
export const HOME_SHELVES = {
  courses: [
    { title: "Your first week on the unit", meta: "Curiosity Led course · 20 minutes", status: "Done" },
    { title: "Leading a change on a live unit", meta: "Curiosity Led course · 35 minutes", status: "In a journey" },
    { title: "Delegation without drift", meta: "Curiosity Led course · 25 minutes", status: "In a journey" },
  ],
  experiences: [
    { title: "Shadow a full shift, both ends of the day", meta: "Summit Freight · this week", status: "Open" },
    { title: "Listen-only one-to-ones with every direct report", meta: "HealthCo · practice", status: "Done" },
    { title: "A development conversation with each rising nurse", meta: "HealthCo · day 180", status: "Later" },
  ],
};
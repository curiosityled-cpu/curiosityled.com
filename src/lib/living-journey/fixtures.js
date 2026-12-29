/**
 * Synthetic journey fixtures for the Living Journey Design Lab (P1).
 *
 * Every value here is local mock configuration. Nothing in this file is read
 * from, or written to, a Journey, JourneyEnrollment or any other live record.
 *
 * Shape of a fixture:
 *   id, name, scenario, demonstrates        — what the fixture is for
 *   journey                                  — title, objective, audience
 *   chapters[]                               — reusable chapter configuration
 *   unsectionedMissions[]                    — a flat journey with no sections
 *   seeded[]                                 — mission keys already complete ("<chapterKey>/<missionKey>")
 *
 * Shape of a chapter:
 *   key, label, range, objective, summary
 *   worldId                                  — which Living World it stands in (null = list only)
 *   requires[]                               — chapter keys that must be complete before it opens
 *   hotspots[]                               — where each mission sits in the world artwork
 *   missions[]                               — the chapter's activities
 *   briefing / recap                         — chapter entry and completion narrative
 */

const UNIT = "nursing_unit";
const OPS = "nursing_operations";

const CH_WEEK1 = {
  key: "ch-week1",
  label: "First week on the unit",
  range: "Days 1–7",
  objective:
    "Find your footing: the people, the rhythm, and what a safe shift actually looks like here.",
  summary:
    "You have inherited a floor and a team you did not choose. This week is for orientation, listening and naming what you notice before you change anything.",
  worldId: UNIT,
  requires: [],
  briefing: {
    title: "Before you walk the floor",
    body: "Nothing this week asks you to fix anything. You are building the picture you will act from later.",
    points: [
      "Meet the people who keep the unit running, including the ones who are not on the org chart.",
      "Notice what the team already protects, and why.",
      "Leave with three things you could not have known from the dashboard.",
    ],
  },
  recap: {
    title: "Week one, closed",
    body: "You now hold a picture of the unit that no report would have given you. The next month turns that picture into agreements.",
    highlights: [
      "You mapped the floor and its real escalation routes.",
      "You had three listening conversations, not performance reviews.",
      "You have an honest baseline for how safe care feels to the team.",
    ],
  },
  hotspots: [
    { id: "hs-w1-station", missionKey: "unit-orientation", label: "The nurses' station", x: 30, y: 58 },
    { id: "hs-w1-board", missionKey: "safety-baseline", label: "The safety board", x: 47, y: 39 },
    { id: "hs-w1-corridor", missionKey: "shift-handover", label: "Handover in the corridor", x: 63, y: 49 },
    { id: "hs-w1-room", missionKey: "one-to-ones-first-round", label: "Three short conversations", x: 80, y: 68 },
  ],
  missions: [
    {
      key: "unit-orientation",
      title: "Walk the floor end to end",
      kind: "resource",
      required: true,
      minutes: 15,
      summary:
        "Rooms, station, supply, escalation routes — read the unit the way a shift does.",
      prepare: [
        "Walk it once without a purpose, then once with this question: where would a bad night become visible first?",
        "Note the two places people gather when something is wrong.",
      ],
      reflect: ["What did the floor tell you that the handover did not?"],
      content: {
        heading: "Reading a unit in one walk",
        bullets: [
          "Start where the shift starts: the station, the board, the phone that rings first.",
          "Follow one patient journey from arrival to discharge and note every handoff.",
          "Find the escalation route — physical, not written — and who actually uses it.",
          "Check supply and equipment where the work happens, not where it is stored.",
        ],
      },
    },
    {
      key: "shift-handover",
      title: "The handover you inherited",
      kind: "module",
      required: true,
      minutes: 20,
      summary:
        "A guided conversation about what the outgoing charge nurse chose to tell you, and what was left out.",
      prepare: [
        "Bring the last handover you received. We will read it together.",
        "Notice what was framed as a fact and what was framed as a worry.",
      ],
      reflect: ["What will you change about how handover reaches you?"],
      content: {
        opening:
          "Tell me about the handover you walked into on your first shift. What did it tell you, and what did it quietly leave out?",
      },
    },
    {
      key: "safety-baseline",
      title: "How safe does care feel here?",
      kind: "signal",
      required: true,
      minutes: 10,
      summary:
        "A short baseline signal, so your later read of the unit has something honest to compare against.",
      prepare: [
        "Answer as the manager you are this week, not the one you intend to be by month six.",
      ],
      reflect: ["Which answer surprised you?"],
      content: {
        questions: [
          {
            q: "Staff would speak up here if they saw something unsafe.",
            options: ["Strongly agree", "Agree", "Disagree", "Strongly disagree"],
          },
          {
            q: "I can name the three risks most likely to harm a patient this month.",
            options: ["Yes, clearly", "Roughly", "Not yet"],
          },
        ],
      },
    },
    {
      key: "one-to-ones-first-round",
      title: "Three fifteen-minute conversations",
      kind: "experience",
      required: false,
      minutes: 45,
      summary:
        "Sit with three nurses — one new, one long-serving, one on nights — and ask nothing about performance.",
      prepare: [
        "Ask what makes a shift go well, not what is broken.",
        "Do not take notes in the room; write them down afterwards.",
      ],
      reflect: ["What did all three of them say without saying it?"],
      content: {
        checklist: [
          "Fifteen minutes with a nurse in their first year.",
          "Fifteen minutes with someone who has been on this unit over five years.",
          "Fifteen minutes with a night-shift nurse.",
          "Write one paragraph per conversation, afterwards.",
        ],
      },
    },
  ],
};

const CH_D30 = {
  key: "ch-d30",
  label: "First thirty days",
  range: "Days 8–30",
  objective:
    "Turn observation into a first set of operating agreements the team helped you make.",
  summary:
    "You know the floor now. This month is about the agreements that decide whether a shift goes well: staffing, escalation and how people are heard.",
  worldId: UNIT,
  requires: ["ch-week1"],
  briefing: {
    title: "From noticing to agreeing",
    body: "You are not writing policy. You are making two or three working agreements explicit, with the people who have to live inside them.",
    points: [
      "Read your staffing reality before you propose anything.",
      "Agree escalation with charge nurses, not for them.",
      "Close the loop on what you heard in week one, out loud.",
    ],
  },
  recap: {
    title: "Thirty days, closed",
    body: "The unit now has agreements it did not have a month ago, and the team knows what you do with what they tell you.",
    highlights: [
      "You can read a staffing grid against acuity.",
      "Escalation and handover norms are written down and agreed.",
      "The people you listened to in week one have heard what changed because of it.",
    ],
  },
  hotspots: [
    { id: "hs-d30-grid", missionKey: "staffing-rhythm", label: "The staffing grid", x: 22, y: 44 },
    { id: "hs-d30-charge", missionKey: "charge-nurse-agreements", label: "Charge nurse huddle", x: 45, y: 62 },
    { id: "hs-d30-listen", missionKey: "listening-round", label: "The listening round", x: 70, y: 47 },
    { id: "hs-d30-pulse", missionKey: "thirty-day-pulse", label: "Thirty-day pulse", x: 86, y: 66 },
  ],
  missions: [
    {
      key: "staffing-rhythm",
      title: "Read a staffing grid against acuity",
      kind: "course",
      required: true,
      minutes: 25,
      summary:
        "Four short lessons on why a full roster can still be an unsafe shift.",
      prepare: [
        "Have last week's roster in front of you while you work through this.",
        "Look for the shift where the numbers looked fine and the night did not.",
      ],
      reflect: ["Which shift would you now staff differently, and what would you give up?"],
      content: {
        heading: "Why headcount is not safety",
        bullets: [
          "Acuity, not count, decides whether a shift is survivable.",
          "The riskiest hour is usually the handover, not the middle of the shift.",
          "Agency and float staff carry a hidden onboarding cost on every shift.",
          "One unfilled vacancy changes who is free when something goes wrong.",
        ],
      },
    },
    {
      key: "charge-nurse-agreements",
      title: "Agree escalation with your charge nurses",
      kind: "experience",
      required: true,
      minutes: 40,
      summary:
        "A working session with the charge nurses: what gets escalated, to whom, and by when.",
      prepare: [
        "Bring the last three escalations that went badly, not the ones that went well.",
        "Leave with two agreements written in their words.",
      ],
      reflect: ["Where did the agreement get weaker in the room, and why?"],
      content: {
        checklist: [
          "Name the three situations that must always reach you.",
          "Agree the response time you will actually hold on a bad night.",
          "Write the agreement down and post it at the station.",
          "Tell the wider team what changed, on the next shift.",
        ],
      },
    },
    {
      key: "listening-round",
      title: "Close the loop on what you heard",
      kind: "module",
      required: true,
      minutes: 20,
      summary:
        "A conversation about what you promised in week one, what you can keep, and how to say what you cannot.",
      prepare: [
        "List what people asked for and what you can realistically move this quarter.",
        "Decide the sentence you will use for the ones you cannot.",
      ],
      reflect: ["What does the team now believe you do with what they tell you?"],
      content: {
        opening:
          "You have a list of what the team asked for. Which of it can you actually move this quarter, and how will you say the rest out loud?",
      },
    },
    {
      key: "thirty-day-pulse",
      title: "Re-run the safety pulse",
      kind: "signal",
      required: false,
      minutes: 8,
      summary: "The same two questions as week one, so you can see movement rather than memory.",
      prepare: ["Answer honestly, even where the answer is worse than week one."],
      reflect: ["Is the change real, or is it people being polite to the new manager?"],
    },
  ],
};

const CH_D90 = {
  key: "ch-d90",
  label: "First ninety days",
  range: "Days 31–90",
  objective:
    "Move from stabilising the unit to shaping how it runs, with evidence rather than instinct.",
  summary:
    "You are past survival. This quarter asks you to run a real quality review, hold the conversation you have been avoiding, and commit to one measurable change.",
  worldId: OPS,
  requires: ["ch-d30"],
  briefing: {
    title: "You are now leading, not landing",
    body: "The unit is stable enough to improve. Choose one thing, measure it honestly, and let the team own part of it.",
    points: [
      "Pick a metric that matters to patients, not one that flatters the unit.",
      "The conversation you are avoiding is the work this quarter.",
      "One measurable commitment beats five intentions.",
    ],
  },
  recap: {
    title: "Ninety days, closed",
    body: "You can now describe your unit in numbers and in people, and you have moved at least one of them.",
    highlights: [
      "A quality review was run and shared, not filed.",
      "A hard conversation happened and the relationship survived it.",
      "One improvement is underway with the team, not for them.",
    ],
  },
  hotspots: [
    { id: "hs-d90-board", missionKey: "quality-review", label: "The quality wall", x: 26, y: 38 },
    { id: "hs-d90-desk", missionKey: "difficult-conversation", label: "The quiet office", x: 52, y: 58 },
    { id: "hs-d90-flow", missionKey: "improvement-commitment", label: "Patient flow display", x: 74, y: 42 },
    { id: "hs-d90-review", missionKey: "ninety-day-review", label: "Director's review", x: 87, y: 66 },
  ],
  missions: [
    {
      key: "quality-review",
      title: "Run one quality review properly",
      kind: "course",
      required: true,
      minutes: 30,
      summary:
        "How to read a metric, find the two shifts driving it, and say what you do not yet know.",
      prepare: [
        "Choose the metric you would defend to a patient's family.",
        "Write down your hypothesis before you open the data.",
      ],
      reflect: ["What did the data contradict that you were sure of?"],
      content: {
        heading: "A review that survives scrutiny",
        bullets: [
          "Separate the outcome from the process that produced it.",
          "Look for the shift, day and role where the number changes.",
          "State the limit of what the data can tell you, in the same breath.",
          "Bring one question to the team rather than one conclusion.",
        ],
      },
    },
    {
      key: "difficult-conversation",
      title: "The conversation you are avoiding",
      kind: "module",
      required: true,
      minutes: 25,
      summary:
        "Rehearse it with Atreus before you have it with a person, including the part where they push back.",
      prepare: [
        "Name the behaviour, not the person's character.",
        "Decide what you are asking for, in one sentence, before you start.",
      ],
      reflect: ["What will you do differently in the first sixty seconds?"],
      content: {
        opening:
          "Tell me who the conversation is with and what you have been telling yourself about why now is not the right time.",
      },
    },
    {
      key: "improvement-commitment",
      title: "Commit to one measurable improvement",
      kind: "experience",
      required: true,
      minutes: 60,
      summary:
        "With the team, choose one change, define how you will know it worked, and set a review date.",
      prepare: [
        "Bring the review findings, not a solution.",
        "Let the team choose between two options you can actually resource.",
      ],
      reflect: ["Who owns this now, and what happens if they leave?"],
      content: {
        checklist: [
          "Share the review with the whole team, including nights.",
          "Agree one change, with a named owner.",
          "Define the measure and the review date.",
          "Put the review date in the unit calendar.",
        ],
      },
    },
    {
      key: "ninety-day-review",
      title: "Ninety-day review with your director",
      kind: "signal",
      required: true,
      minutes: 15,
      summary:
        "A structured self-assessment before the formal review, so you walk in with your own read.",
      prepare: ["Answer for yourself first. The director's version comes after."],
      reflect: ["What would you want to be true by month six?"],
      content: {
        questions: [
          {
            q: "The unit is measurably safer than when I arrived.",
            options: ["Yes, with evidence", "Probably", "Not yet"],
          },
          {
            q: "I would raise a serious concern about my own unit in front of my director.",
            options: ["Yes", "Hesitate", "No"],
          },
        ],
      },
    },
  ],
};

const CH_D180 = {
  key: "ch-d180",
  label: "First six months",
  range: "Months 4–6",
  objective:
    "Lead beyond your own unit, and build a pace you can hold for years rather than months.",
  summary:
    "Your unit is no longer the whole job. This chapter is about the relationships outside it and the sustainability of how you are working.",
  worldId: OPS,
  requires: ["ch-d90"],
  briefing: {
    title: "The wider hospital",
    body: "Influence at this stage comes from relationships you build before you need them.",
    points: [
      "Two relationships outside your unit, deliberately built.",
      "Read your retention data as a signal about your leadership, not the market.",
      "Check the pace you are keeping against the one you can sustain.",
    ],
  },
  recap: {
    title: "Six months, closed",
    body: "You are leading a unit that knows you, inside a hospital that now knows your unit.",
    highlights: [
      "Two cross-department relationships are working.",
      "You have a retention hypothesis you can test.",
      "You have named what you will stop doing.",
    ],
  },
  hotspots: [
    { id: "hs-d180-peer", missionKey: "peer-network", label: "Across the corridor", x: 24, y: 52 },
    { id: "hs-d180-data", missionKey: "retention-plan", label: "Retention data", x: 55, y: 40 },
    { id: "hs-d180-pace", missionKey: "sustainability-check", label: "Your own pace", x: 79, y: 62 },
  ],
  missions: [
    {
      key: "peer-network",
      title: "Two relationships outside your unit",
      kind: "experience",
      required: true,
      minutes: 60,
      summary:
        "Build working relationships with a peer manager and one department you depend on.",
      prepare: [
        "Offer something first: information, cover, a useful introduction.",
        "Ask what makes their week hard before you describe yours.",
      ],
      reflect: ["Who would pick up the phone for you at 2am now?"],
      content: {
        checklist: [
          "Identify one peer manager you would want in a crisis.",
          "Identify one department your unit depends on most.",
          "Have a coffee with each, with no agenda attached.",
          "Follow up within a week with something useful.",
        ],
      },
    },
    {
      key: "retention-plan",
      title: "Read your retention data",
      kind: "course",
      required: true,
      minutes: 30,
      summary:
        "Turn turnover numbers into a testable hypothesis about your own leadership.",
      prepare: [
        "Separate leavers in their first year from leavers after three.",
        "Look at who left your unit for another unit in the same hospital.",
      ],
      reflect: ["What would you have to change about your own week to move this?"],
      content: {
        heading: "Retention is a leadership signal",
        bullets: [
          "First-year leavers usually reflect onboarding, not pay.",
          "Internal moves are the quietest form of turnover.",
          "Exit interviews are late; stay conversations are early.",
          "One predictable manager beats one flexible rota.",
        ],
      },
    },
    {
      key: "sustainability-check",
      title: "Is this pace sustainable?",
      kind: "signal",
      required: false,
      minutes: 10,
      summary: "A short check on the load you are carrying, for you rather than for a report.",
      prepare: ["Answer as if nobody senior will read it."],
      reflect: ["What will you stop doing next month?"],
    },
  ],
};

const CH_D180_EMPTY = {
  ...CH_D180,
  key: "ch-d180",
  hotspots: [],
  missions: [],
  emptyNote:
    "This milestone is delivered by your employer as a two-day leadership intensive. Nothing is configured here, and the prototype shows the chapter as empty rather than inventing activities.",
};

const CH_LEADING_SELF = {
  key: "ch-leading-self",
  label: "Leading yourself first",
  range: "Weeks 1–4",
  objective: "Understand the leadership pattern you bring to a shift before you ask anything of anyone else.",
  summary:
    "This chapter runs in parallel with the operational one. You can start either, and both open the third.",
  worldId: UNIT,
  requires: [],
  briefing: {
    title: "Two doors, either order",
    body: "This journey lets you choose. Nothing here is gated behind the other chapter.",
    points: ["Start with whichever feels closer to this week's reality."],
  },
  recap: {
    title: "Pattern named",
    body: "You can describe how you show up under pressure, and what you want to change about it.",
    highlights: ["Your pattern is named.", "You have one behaviour to practise."],
  },
  hotspots: [
    { id: "hs-ls-station", missionKey: "your-pattern", label: "Under pressure", x: 32, y: 55 },
    { id: "hs-ls-room", missionKey: "pattern-in-practice", label: "In practice", x: 68, y: 62 },
  ],
  missions: [
    {
      key: "your-pattern",
      title: "Your pattern under pressure",
      kind: "module",
      required: true,
      minutes: 25,
      summary: "A guided conversation about what you do when a shift goes wrong.",
      prepare: ["Bring one shift you would not want observed."],
      reflect: ["What does the team see when you are under pressure?"],
      content: {
        opening:
          "Describe the last shift that went badly. Not what happened — what you did in the first ten minutes.",
      },
    },
    {
      key: "pattern-in-practice",
      title: "Practise the opposite",
      kind: "experience",
      required: true,
      minutes: 30,
      summary: "Choose one behaviour that is the opposite of your default and use it twice this week.",
      prepare: ["Pick something small enough to actually do on a busy Tuesday."],
      reflect: ["What did people do differently when you changed first?"],
      content: {
        checklist: [
          "Choose one behaviour to practise.",
          "Use it in two real situations.",
          "Ask one person afterwards what they noticed.",
        ],
      },
    },
    {
      key: "charge-nurse-pulse",
      title: "Confidence pulse",
      kind: "signal",
      required: false,
      minutes: 8,
      summary: "A short read on how steady you feel leading this team.",
      prepare: ["Answer quickly, before you edit yourself."],
      reflect: ["What would raise this by one point?"],
    },
  ],
};

const CH_OPERATIONS_BASICS = {
  key: "ch-operations-basics",
  label: "Running the shift",
  range: "Weeks 1–4",
  objective: "Learn the operational mechanics that decide whether a shift is survivable.",
  summary:
    "Staffing, flow and escalation. Runs in parallel with the leadership chapter; neither blocks the other.",
  worldId: OPS,
  requires: [],
  briefing: {
    title: "The mechanics",
    body: "Operational confidence is what buys you the room to lead.",
    points: ["Bring a real roster and a real escalation from last week."],
  },
  recap: {
    title: "Mechanics, closed",
    body: "You can read the shift before it happens and intervene earlier.",
    highlights: ["You can read acuity against staffing.", "Escalation has a route you trust."],
  },
  hotspots: [
    { id: "hs-ob-grid", missionKey: "acuity-staffing", label: "Acuity and staffing", x: 28, y: 42 },
    { id: "hs-ob-drill", missionKey: "escalation-drill", label: "Escalation drill", x: 58, y: 60 },
    { id: "hs-ob-flow", missionKey: "flow-check", label: "Flow check", x: 82, y: 44 },
  ],
  missions: [
    {
      key: "acuity-staffing",
      title: "Acuity against staffing",
      kind: "course",
      required: true,
      minutes: 25,
      summary: "The operational core: why the number on the roster is not the number on the floor.",
      prepare: ["Have a real roster in front of you."],
      reflect: ["Where would you intervene earlier next week?"],
    },
    {
      key: "escalation-drill",
      title: "Run an escalation drill",
      kind: "experience",
      required: true,
      minutes: 45,
      summary: "Test the escalation route on a quiet day so it holds on a bad one.",
      prepare: ["Tell the team it is a drill, and that being slow is useful information."],
      reflect: ["Where did the route break?"],
      content: {
        checklist: [
          "Pick one scenario that must reach you.",
          "Run it once without warning the wider team.",
          "Time it from first concern to your phone.",
          "Fix the one step that added the most time.",
        ],
      },
    },
    {
      key: "flow-check",
      title: "Flow check",
      kind: "signal",
      required: false,
      minutes: 8,
      summary: "How much of the week was decided by flow rather than by your unit?",
      prepare: ["Answer for last week specifically."],
      reflect: ["What would you escalate upward, rather than absorb?"],
    },
  ],
};

const CH_LEADING_OTHERS = {
  key: "ch-leading-others",
  label: "Leading the team you have",
  range: "Weeks 5–8",
  objective: "Put both foundations to work in one deliberate change with the team.",
  summary: "Opens once both parallel chapters are complete. The only gated chapter in this journey.",
  worldId: OPS,
  requires: ["ch-leading-self", "ch-operations-basics"],
  briefing: {
    title: "Both doors are open",
    body: "You now have the pattern and the mechanics. This chapter asks for one change that uses both.",
    points: ["Choose something the team will feel within a fortnight."],
  },
  recap: {
    title: "One change, owned",
    body: "The team has one improvement it helped design and can describe without you.",
    highlights: ["A change is underway.", "An owner other than you exists."],
  },
  hotspots: [
    { id: "hs-lo-team", missionKey: "team-change", label: "The team change", x: 34, y: 50 },
    { id: "hs-lo-review", missionKey: "change-review", label: "Review", x: 72, y: 58 },
  ],
  missions: [
    {
      key: "team-change",
      title: "Design one change with the team",
      kind: "experience",
      required: true,
      minutes: 60,
      summary: "Use your pattern and the mechanics together on a single, visible change.",
      prepare: ["Bring two options you can resource, not a blank page."],
      reflect: ["What did the team decide that you would not have?"],
      content: {
        checklist: [
          "Bring two resourced options to the team.",
          "Let them choose and name an owner.",
          "Agree how you will know it worked.",
        ],
      },
    },
    {
      key: "change-review",
      title: "Review the change honestly",
      kind: "signal",
      required: true,
      minutes: 12,
      summary: "A short read on whether the change is real or was absorbed by the week.",
      prepare: ["Answer for the team, not for the report."],
      reflect: ["What would you stop doing to protect this?"],
    },
  ],
};

const CH_DELEGATION = {
  key: "ch-delegation",
  label: "Delegation essentials",
  range: "One focus area",
  objective: "Delegate two real things this fortnight, and keep the accountability that belongs to you.",
  summary:
    "A single-section journey: everything you need sits in one chapter, with no milestone progression to wait for.",
  worldId: UNIT,
  requires: [],
  briefing: {
    title: "One chapter, one focus",
    body: "This journey has a single section, so there is nothing to unlock. Work through it in any order.",
    points: ["Pick two things you are still holding that someone else could own."],
  },
  recap: {
    title: "Delegation, closed",
    body: "Two things have moved off your plate and stayed moved.",
    highlights: ["Two handovers made explicit.", "One check-in rhythm agreed."],
  },
  hotspots: [
    { id: "hs-dg-station", missionKey: "what-to-delegate", label: "What to hand over", x: 30, y: 52 },
    { id: "hs-dg-handover", missionKey: "hand-it-over", label: "The handover", x: 60, y: 60 },
    { id: "hs-dg-check", missionKey: "delegation-check", label: "Check-in", x: 82, y: 46 },
  ],
  missions: [
    {
      key: "what-to-delegate",
      title: "Decide what to hand over",
      kind: "resource",
      required: true,
      minutes: 12,
      summary: "A short read on the difference between handing over a task and handing over ownership.",
      prepare: ["List the five things you did last week that someone else could have owned."],
      reflect: ["Which of those are you keeping for a reason you could say out loud?"],
      content: {
        heading: "Task, or ownership?",
        bullets: [
          "A task has a finish line. Ownership has a standard.",
          "Delegate the outcome and the constraint, not the steps.",
          "Keep the accountability; give away the execution.",
          "Say what good looks like before you say when it is due.",
        ],
      },
    },
    {
      key: "hand-it-over",
      title: "Hand two things over properly",
      kind: "experience",
      required: true,
      minutes: 40,
      summary: "Two real handovers, each with a standard, a boundary and a first checkpoint.",
      prepare: ["Choose people who are ready for the ownership, not just available."],
      reflect: ["What did you almost take back, and why?"],
      content: {
        checklist: [
          "Choose two things you currently own.",
          "Name the standard and the boundary for each.",
          "Agree the first checkpoint date.",
          "Tell the people who used to come to you where to go now.",
        ],
      },
    },
    {
      key: "delegation-check",
      title: "Delegation check-in",
      kind: "signal",
      required: false,
      minutes: 8,
      summary: "A short read on whether the handover actually moved.",
      prepare: ["Answer about the two things you handed over, specifically."],
      reflect: ["What would you hand over next?"],
    },
  ],
};

const UNSECTIONED = [
  {
    key: "float-orientation",
    title: "Induction walk-through",
    kind: "resource",
    required: true,
    minutes: 15,
    summary: "The float pool induction, read the way a shift reads it.",
    prepare: ["Read it on a shift, not before one."],
    reflect: ["What would a new float nurse get wrong first?"],
  },
  {
    key: "float-escalation",
    title: "Where a float nurse escalates",
    kind: "module",
    required: true,
    minutes: 20,
    summary: "A guided conversation about escalation when you are the newcomer on the floor.",
    prepare: ["Bring one shift where you were unsure who to call."],
    reflect: ["What will you make explicit for the next float nurse?"],
    content: {
      opening:
        "You are the most senior person in the room and the newest person on the unit. Who do you call, and how do you decide?",
    },
  },
  {
    key: "float-pulse",
    title: "First-month pulse",
    kind: "signal",
    required: true,
    minutes: 8,
    summary: "How supported do you feel as a new leader in an unfamiliar unit?",
    prepare: ["Answer for the last two weeks."],
    reflect: ["What would have helped in week one?"],
  },
  {
    key: "float-relationship",
    title: "One relationship per unit",
    kind: "experience",
    required: false,
    minutes: 30,
    summary: "Build one anchor relationship in each unit you cover.",
    prepare: ["Choose people who are on shift when you are."],
    reflect: ["Who would notice if you stopped covering this unit?"],
  },
];

export const FIXTURES = [
  {
    id: "early-sequential",
    name: "Early sequential",
    scenario: "Early-stage sequential journey",
    demonstrates:
      "A first-year nurse manager in week one: chapter one open, everything after it gated behind it.",
    journey: {
      title: "First Year as a Nurse Manager",
      objective:
        "Lead a hospital unit from surviving the first month to running it deliberately by the end of year one.",
      audience: "Newly appointed nurse managers · HealthCo demo tenant",
      durationLabel: "12 months · 4 milestone chapters",
    },
    chapters: [CH_WEEK1, CH_D30, CH_D90, CH_D180],
    seeded: ["ch-week1/unit-orientation", "ch-week1/shift-handover"],
  },
  {
    id: "later-sequential",
    name: "Later sequential",
    scenario: "Later-stage sequential journey",
    demonstrates:
      "The same journey at month three: earlier chapters closed, one current, one still locked with a preview.",
    journey: {
      title: "First Year as a Nurse Manager",
      objective:
        "Lead a hospital unit from surviving the first month to running it deliberately by the end of year one.",
      audience: "Newly appointed nurse managers · HealthCo demo tenant",
      durationLabel: "12 months · 4 milestone chapters",
    },
    chapters: [CH_WEEK1, CH_D30, CH_D90, CH_D180],
    seeded: [
      "ch-week1/unit-orientation",
      "ch-week1/shift-handover",
      "ch-week1/safety-baseline",
      "ch-week1/one-to-ones-first-round",
      "ch-d30/staffing-rhythm",
      "ch-d30/charge-nurse-agreements",
      "ch-d30/listening-round",
      "ch-d90/quality-review",
    ],
  },
  {
    id: "parallel",
    name: "Parallel",
    scenario: "Parallel journey with multiple available chapters",
    demonstrates:
      "Two chapters open at once with no dependency between them, and a third gated behind both.",
    journey: {
      title: "Charge Nurse to Unit Leader",
      objective:
        "Prepare an experienced charge nurse to hold operational and people leadership at the same time.",
      audience: "Charge nurses stepping up · Summit Freight leadership pilot",
      durationLabel: "8 weeks · 3 chapters, two in parallel",
    },
    chapters: [CH_LEADING_SELF, CH_OPERATIONS_BASICS, CH_LEADING_OTHERS],
    seeded: ["ch-leading-self/your-pattern"],
  },
  {
    id: "single-section",
    name: "Single section",
    scenario: "Single-section journey",
    demonstrates:
      "A focused journey with one chapter and nothing to unlock: the smallest valid shape.",
    journey: {
      title: "Delegation Essentials",
      objective: "Hand over two real things without losing the accountability that belongs to you.",
      audience: "Any people manager · open enrolment",
      durationLabel: "Two weeks · one chapter",
    },
    chapters: [CH_DELEGATION],
    seeded: [],
  },
  {
    id: "empty-chapter",
    name: "Empty chapter",
    scenario: "Empty chapter in an otherwise populated journey",
    demonstrates:
      "A milestone with no configured activities, because the employer delivers it. Shown honestly as empty.",
    journey: {
      title: "First Year as a Nurse Manager",
      objective:
        "Lead a hospital unit from surviving the first month to running it deliberately by the end of year one.",
      audience: "Newly appointed nurse managers · HealthCo demo tenant",
      durationLabel: "12 months · 4 milestone chapters",
    },
    chapters: [CH_WEEK1, CH_D30, CH_D90, CH_D180_EMPTY],
    seeded: [
      "ch-week1/unit-orientation",
      "ch-week1/shift-handover",
      "ch-week1/safety-baseline",
      "ch-week1/one-to-ones-first-round",
      "ch-d30/staffing-rhythm",
      "ch-d30/charge-nurse-agreements",
      "ch-d30/listening-round",
      "ch-d30/thirty-day-pulse",
      "ch-d90/quality-review",
      "ch-d90/difficult-conversation",
      "ch-d90/improvement-commitment",
      "ch-d90/ninety-day-review",
    ],
  },
  {
    id: "unsectioned",
    name: "Unsectioned",
    scenario: "Unsectioned journey",
    demonstrates:
      "A journey with no milestone sections at all: one implicit chapter, list mode only, no world.",
    journey: {
      title: "Float Pool Leadership Induction",
      objective:
        "Bring an experienced leader up to speed quickly across units they do not yet know.",
      audience: "Float pool leads · induction pathway",
      durationLabel: "4 weeks · no milestone sections",
    },
    chapters: [],
    unsectionedMissions: UNSECTIONED,
    seeded: ["float-orientation"],
  },
];

export const fixtureById = (id) => FIXTURES.find((f) => f.id === id) || FIXTURES[0];
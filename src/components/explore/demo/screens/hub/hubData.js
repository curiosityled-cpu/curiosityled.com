/**
 * The Leadership Intelligence Hub, as the demo tells it.
 *
 * Every number and sentence the hub shows lives here, keyed by lifecycle stage,
 * so selecting a stage re-prioritises the whole view exactly as the live page
 * does: the scorecards, the priority rail, the briefing, the health split and
 * the wellbeing signals all move together.
 */

const series = (start, step, wobble) =>
  Array.from({ length: 14 }, (_, i) => ({
    v: Math.round(start + step * i + wobble * Math.sin(i * 1.15)),
  }));

export const STAGES = [
  { id: "attraction", label: "Attract & Hire", description: "Pipeline & leadership signals" },
  { id: "onboarding", label: "Onboarding", description: "90-day integration" },
  { id: "development", label: "Develop", description: "Coaching & capability" },
  { id: "performance", label: "Perform", description: "Goals & effectiveness" },
  { id: "transition", label: "Mobility & Succession", description: "Readiness decisions" },
  { id: "retention", label: "Retain", description: "Flight risk & loyalty" },
  { id: "separation", label: "Separation", description: "Exit & continuity" },
];

const ALL = {
  health: { value: "62%", note: "Needs attention — review urgently", sub: "Manager Effectiveness Index" },
  risk: { value: "9", note: "leaders requiring review this cycle", sub: "3 in Perform · 2 in Onboarding · 4 in Develop" },
  bench: { value: "74%", note: "weighted bench score · 12 assessed leaders" },
  confidence: { pct: 80, note: "4 of 5 signals active", sub: "HRIS, goals, learning and check-ins connected. Engagement is not." },
  priorities: [
    { label: "9 at-risk leaders", tone: "red" },
    { label: "Decision-making gap", tone: "amber" },
    { label: "Thin bench at director level", tone: "amber" },
    { label: "Engagement not connected", tone: "slate" },
    { label: "6 high-potentials identified", tone: "emerald" },
  ],
  briefing: {
    headline: "Manager effectiveness is holding, but the load is uneven across three stages",
    intro:
      "Nine leaders show two or more risk flags this cycle. The pattern concentrates in Perform and Onboarding, where load and clarity are moving in opposite directions.",
    kv: [
      { k: "Strongest signal", v: "Check-in completion, 88% across 40 leaders" },
      { k: "Weakest signal", v: "Decision quality, 58% against a 65% target" },
      { k: "Evidence base", v: "38 assessments, 214 goals, 96 check-ins" },
    ],
    context:
      "The gap is not capability. Managers in the flagged cohort complete development at the same rate as everyone else. What separates them is decision quality under load, which shows up first in the Perform stage.",
    risk: {
      severity: "Medium",
      title: "Decision-Making Gap Detected",
      description: "Org-wide DM average is 58%, below the 65% target.",
    },
    kpi: { atRisk: "9", highPotential: "6", assessments: "38" },
  },
  orgHealth: { atRisk: 9, developing: 14, onTrack: 17, noData: 0 },
  talent: [
    { role: "Director", ready: "3 of 8", note: "Two roles with no ready successor" },
    { role: "Senior manager", ready: "6 of 12", note: "Ready-now bench above target" },
    { role: "Team leader", ready: "11 of 20", note: "Depth improving quarter on quarter" },
  ],
  workforce: [
    { label: "Voluntary attrition", value: "7.4%", note: "Below the 9% plan" },
    { label: "Flight risk flagged", value: "5", note: "Two in Retain, three in Perform" },
    { label: "Stay conversations", value: "12", note: "Logged this quarter" },
  ],
  wellbeing: {
    engagers: 68,
    stretched: 34,
    stall: 41,
    delegation: 47,
    friction: 22,
    energy: series(58, 0.6, 4),
    confidenceTrend: series(61, 0.4, 5),
    overload: { low: 52, moderate: 33, high: 15 },
  },
};

const ATTRACTION = {
  ...ALL,
  health: { value: "66%", note: "Watch — the intake pipeline is thin", sub: "Manager Effectiveness Index" },
  risk: { value: "4", note: "leaders requiring review this cycle", sub: "2 open director roles with no successor" },
  bench: { value: "71%", note: "weighted bench score · 9 assessed leaders" },
  confidence: { pct: 72, note: "4 of 5 signals active", sub: "HRIS and hiring data connected. Engagement is not." },
  priorities: [
    { label: "4 at-risk leaders", tone: "red" },
    { label: "2 director roles with no successor", tone: "amber" },
    { label: "Time to hire 41 days", tone: "slate" },
    { label: "Engagement not connected", tone: "slate" },
  ],
  briefing: {
    headline: "Hiring is steady, but the director pipeline is thin",
    intro:
      "Four leaders need review this cycle and two director roles have no ready successor. The risk sits in the intake, not in the development that follows it.",
    kv: [
      { k: "Strongest signal", v: "Offer acceptance, 88%" },
      { k: "Weakest signal", v: "Ready-now bench at director level, 29%" },
      { k: "Evidence base", v: "9 assessments, 14 open roles" },
    ],
    context:
      "External hires arrive with stronger decision-quality scores than internal promotions. The gap opens in the first ninety days, which is why Onboarding carries the follow-through.",
    risk: {
      severity: "Medium",
      title: "Succession gap at director level",
      description: "Two of eight director roles have no ready successor.",
    },
    kpi: { atRisk: "4", highPotential: "3", assessments: "9" },
  },
  orgHealth: { atRisk: 4, developing: 6, onTrack: 9, noData: 1 },
  talent: [
    { role: "Director", ready: "2 of 8", note: "Two roles with no ready successor" },
    { role: "Senior manager", ready: "5 of 12", note: "Internal promotions lag external hires" },
    { role: "Team leader", ready: "9 of 20", note: "Pipeline improving" },
  ],
  workforce: [
    { label: "Open leadership roles", value: "14", note: "Six at director level" },
    { label: "Time to hire", value: "41 days", note: "Down from 52" },
    { label: "Offer acceptance", value: "88%", note: "Above the 80% plan" },
  ],
  wellbeing: {
    engagers: 61,
    stretched: 29,
    stall: 38,
    delegation: 44,
    friction: 17,
    energy: series(60, 0.5, 3),
    confidenceTrend: series(58, 0.5, 4),
    overload: { low: 56, moderate: 31, high: 13 },
  },
};

const ONBOARDING = {
  ...ALL,
  health: { value: "58%", note: "Needs attention — first ninety days", sub: "Manager Effectiveness Index" },
  risk: { value: "11", note: "leaders requiring review this cycle", sub: "6 of them inside their first 90 days" },
  bench: { value: "76%", note: "weighted bench score · 11 assessed leaders" },
  confidence: { pct: 78, note: "4 of 5 signals active", sub: "Check-ins and goals connected. Engagement is not." },
  priorities: [
    { label: "11 at-risk leaders", tone: "red" },
    { label: "6 not checked in this week", tone: "amber" },
    { label: "90-day clarity gap", tone: "amber" },
    { label: "Engagement not connected", tone: "slate" },
  ],
  briefing: {
    headline: "New managers are arriving into an unclear first quarter",
    intro:
      "Six of the eleven flagged leaders are inside their first ninety days, and clarity is the signal that drops first.",
    kv: [
      { k: "Strongest signal", v: "First check-in within 3 days, 92%" },
      { k: "Weakest signal", v: "Goal clarity at week three, 54%" },
      { k: "Evidence base", v: "11 assessments, 31 check-ins" },
    ],
    context:
      "Managers who receive a written expectation in week one recover clarity by week six at twice the rate of those who do not. The intervention is small and it is early.",
    risk: {
      severity: "High",
      title: "Onboarding clarity gap",
      description: "Six new managers report unclear expectations in week three.",
    },
    kpi: { atRisk: "11", highPotential: "2", assessments: "11" },
  },
  orgHealth: { atRisk: 11, developing: 9, onTrack: 14, noData: 6 },
  talent: [
    { role: "Director", ready: "3 of 8", note: "One new appointment in onboarding" },
    { role: "Senior manager", ready: "4 of 12", note: "Two hires inside their first 90 days" },
    { role: "Team leader", ready: "10 of 20", note: "Onboarding cohort of six" },
  ],
  workforce: [
    { label: "First-90-day attrition", value: "4.1%", note: "Above the 2.5% plan" },
    { label: "Check-ins completed", value: "72%", note: "New managers trail the org" },
    { label: "Manager 1:1s held", value: "18", note: "In the last two weeks" },
  ],
  wellbeing: {
    engagers: 57,
    stretched: 41,
    stall: 52,
    delegation: 38,
    friction: 29,
    energy: series(52, 0.7, 5),
    confidenceTrend: series(49, 0.8, 6),
    overload: { low: 41, moderate: 38, high: 21 },
  },
};

const DEVELOPMENT = {
  ...ALL,
  health: { value: "64%", note: "Improving — coaching is landing", sub: "Manager Effectiveness Index" },
  risk: { value: "7", note: "leaders requiring review this cycle", sub: "4 with two or more flags" },
  bench: { value: "79%", note: "weighted bench score · 13 assessed leaders" },
  confidence: { pct: 84, note: "5 of 5 signals active", sub: "All five hub signals connected and current." },
  priorities: [
    { label: "7 at-risk leaders", tone: "red" },
    { label: "Learning stall at 38%", tone: "amber" },
    { label: "Delegation gap in 6 teams", tone: "amber" },
    { label: "4 high-potentials ready to stretch", tone: "emerald" },
  ],
  briefing: {
    headline: "Coaching is working where it is specific",
    intro:
      "Seven leaders remain flagged, four with two or more signals. The teams that improved all had a named development action.",
    kv: [
      { k: "Strongest signal", v: "Development actions completed, 71%" },
      { k: "Weakest signal", v: "Learning stall rate, 38%" },
      { k: "Evidence base", v: "14 assessments, 42 learning records" },
    ],
    context:
      "Delegation is the practice that moves decision quality most in this cohort. Six teams show a delegation gap alongside a flat capability score.",
    risk: {
      severity: "Low",
      title: "Development follow-through",
      description: "Three of seven flagged leaders have no development action open.",
    },
    kpi: { atRisk: "7", highPotential: "4", assessments: "14" },
  },
  orgHealth: { atRisk: 7, developing: 12, onTrack: 21, noData: 0 },
  talent: [
    { role: "Director", ready: "4 of 8", note: "One ready-soon successor added" },
    { role: "Senior manager", ready: "7 of 12", note: "Strongest depth in the org" },
    { role: "Team leader", ready: "12 of 20", note: "Coaching cohort of nine" },
  ],
  workforce: [
    { label: "Voluntary attrition", value: "6.8%", note: "Below the 9% plan" },
    { label: "Internal moves", value: "5", note: "Three into stretch roles" },
    { label: "Learning completion", value: "62%", note: "Up nine points this quarter" },
  ],
  wellbeing: {
    engagers: 74,
    stretched: 31,
    stall: 38,
    delegation: 42,
    friction: 19,
    energy: series(63, 0.5, 4),
    confidenceTrend: series(64, 0.6, 4),
    overload: { low: 58, moderate: 30, high: 12 },
  },
};

const PERFORMANCE = {
  ...ALL,
  health: { value: "55%", note: "Needs attention — review urgently", sub: "Manager Effectiveness Index" },
  risk: { value: "14", note: "leaders requiring review this cycle", sub: "9 with three or more flags" },
  bench: { value: "68%", note: "weighted bench score · 10 assessed leaders" },
  confidence: { pct: 86, note: "5 of 5 signals active", sub: "All five hub signals connected and current." },
  priorities: [
    { label: "14 at-risk leaders", tone: "red" },
    { label: "Decision-making gap", tone: "amber" },
    { label: "Goal carry-over in 9 teams", tone: "amber" },
    { label: "5 high-potentials identified", tone: "emerald" },
  ],
  briefing: {
    headline: "Load is the story this cycle, not capability",
    intro:
      "Fourteen leaders carry three or more risk flags. Their capability scores match the rest of the population; their load does not.",
    kv: [
      { k: "Strongest signal", v: "Goal completion, 74%" },
      { k: "Weakest signal", v: "Decision quality under load, 52%" },
      { k: "Evidence base", v: "16 assessments, 96 goals, 41 check-ins" },
    ],
    context:
      "The flagged cohort carries 1.8 times the meeting load of their peers. Decision quality falls before goal completion does, so the check-in signal arrives first.",
    risk: {
      severity: "High",
      title: "Decision-making under load",
      description: "Decision quality falls to 52% in the flagged cohort, against 66% elsewhere.",
    },
    kpi: { atRisk: "14", highPotential: "5", assessments: "16" },
  },
  orgHealth: { atRisk: 14, developing: 10, onTrack: 16, noData: 0 },
  talent: [
    { role: "Director", ready: "3 of 8", note: "Two roles with no ready successor" },
    { role: "Senior manager", ready: "5 of 12", note: "Bench flat against last quarter" },
    { role: "Team leader", ready: "9 of 20", note: "Two ready-now internal moves" },
  ],
  workforce: [
    { label: "Voluntary attrition", value: "8.6%", note: "Close to the 9% plan" },
    { label: "Flight risk flagged", value: "7", note: "Five in the Perform stage" },
    { label: "Overtime hours", value: "1,240", note: "Up 12% on last quarter" },
  ],
  wellbeing: {
    engagers: 66,
    stretched: 44,
    stall: 45,
    delegation: 51,
    friction: 27,
    energy: series(54, 0.7, 6),
    confidenceTrend: series(57, 0.5, 6),
    overload: { low: 39, moderate: 36, high: 25 },
  },
};

const TRANSITION = {
  ...ALL,
  health: { value: "67%", note: "Steady — the bench is the constraint", sub: "Manager Effectiveness Index" },
  risk: { value: "5", note: "leaders requiring review this cycle", sub: "2 critical roles uncovered" },
  bench: { value: "82%", note: "weighted bench score · 12 assessed leaders" },
  confidence: { pct: 81, note: "4 of 5 signals active", sub: "Succession data connected. Engagement is not." },
  priorities: [
    { label: "5 at-risk leaders", tone: "red" },
    { label: "2 critical roles uncovered", tone: "amber" },
    { label: "4 ready-now successors", tone: "emerald" },
    { label: "Engagement not connected", tone: "slate" },
  ],
  briefing: {
    headline: "The bench is deeper than last quarter, but uneven by role",
    intro:
      "Five leaders need review and two critical roles remain uncovered. Ready-now depth improved in every function except operations.",
    kv: [
      { k: "Strongest signal", v: "Ready-now bench, 82% weighted" },
      { k: "Weakest signal", v: "Coverage of critical roles, 6 of 8" },
      { k: "Evidence base", v: "12 assessments, 8 critical roles" },
    ],
    context:
      "Two of the four ready-now successors are in the same team, so a single departure would remove half the depth at director level.",
    risk: {
      severity: "Medium",
      title: "Critical role exposure",
      description: "Two critical roles have a single ready successor.",
    },
    kpi: { atRisk: "5", highPotential: "6", assessments: "12" },
  },
  orgHealth: { atRisk: 5, developing: 11, onTrack: 24, noData: 0 },
  talent: [
    { role: "Director", ready: "4 of 8", note: "Two roles still uncovered" },
    { role: "Senior manager", ready: "8 of 12", note: "Deepest bench this year" },
    { role: "Team leader", ready: "13 of 20", note: "Four ready-now successors" },
  ],
  workforce: [
    { label: "Internal fill rate", value: "64%", note: "Above the 55% target" },
    { label: "Ready-now successors", value: "25", note: "Up four this quarter" },
    { label: "Critical roles covered", value: "6 of 8", note: "Two exposed" },
  ],
  wellbeing: {
    engagers: 70,
    stretched: 30,
    stall: 36,
    delegation: 39,
    friction: 16,
    energy: series(62, 0.5, 3),
    confidenceTrend: series(65, 0.4, 4),
    overload: { low: 55, moderate: 32, high: 13 },
  },
};

const RETENTION = {
  ...ALL,
  health: { value: "61%", note: "Watch — flight risk is rising", sub: "Manager Effectiveness Index" },
  risk: { value: "8", note: "leaders requiring review this cycle", sub: "5 flagged as flight risk" },
  bench: { value: "73%", note: "weighted bench score · 11 assessed leaders" },
  confidence: { pct: 74, note: "4 of 5 signals active", sub: "Engagement is still unconnected, so sentiment is inferred." },
  priorities: [
    { label: "8 at-risk leaders", tone: "red" },
    { label: "5 flight-risk flags", tone: "red" },
    { label: "12 stay conversations logged", tone: "amber" },
    { label: "Engagement not connected", tone: "slate" },
  ],
  briefing: {
    headline: "Five leaders are a retention risk this quarter",
    intro:
      "Eight leaders need review and five carry a flight-risk flag. Three of the five sit in the same team.",
    kv: [
      { k: "Strongest signal", v: "Stay conversations logged, 12" },
      { k: "Weakest signal", v: "Engagement sentiment, not connected" },
      { k: "Evidence base", v: "12 assessments, 28 check-ins" },
    ],
    context:
      "Load and recognition move together in this cohort. Managers who logged a recognition in the last month were half as likely to be flagged.",
    risk: {
      severity: "High",
      title: "Flight risk concentrated in one team",
      description: "Three of five flagged leaders sit in the same team.",
    },
    kpi: { atRisk: "8", highPotential: "3", assessments: "12" },
  },
  orgHealth: { atRisk: 8, developing: 13, onTrack: 19, noData: 0 },
  talent: [
    { role: "Director", ready: "3 of 8", note: "One ready successor flagged at risk" },
    { role: "Senior manager", ready: "6 of 12", note: "Two internal moves open" },
    { role: "Team leader", ready: "10 of 20", note: "Depth holding" },
  ],
  workforce: [
    { label: "Voluntary attrition", value: "9.2%", note: "Above the 9% plan" },
    { label: "Flight risk flagged", value: "5", note: "Three in one team" },
    { label: "Stay conversations", value: "12", note: "Eight completed, four booked" },
  ],
  wellbeing: {
    engagers: 63,
    stretched: 40,
    stall: 44,
    delegation: 48,
    friction: 31,
    energy: series(57, 0.5, 5),
    confidenceTrend: series(56, 0.4, 6),
    overload: { low: 45, moderate: 35, high: 20 },
  },
};

const SEPARATION = {
  ...ALL,
  health: { value: "69%", note: "Steady — continuity held", sub: "Manager Effectiveness Index" },
  risk: { value: "3", note: "leaders requiring review this cycle", sub: "2 exits in progress" },
  bench: { value: "70%", note: "weighted bench score · 9 assessed leaders" },
  confidence: { pct: 69, note: "3 of 5 signals active", sub: "HRIS and goals connected. Learning and engagement are not." },
  priorities: [
    { label: "3 at-risk leaders", tone: "red" },
    { label: "2 handovers in progress", tone: "amber" },
    { label: "1 knowledge transfer incomplete", tone: "amber" },
    { label: "Learning not connected", tone: "slate" },
  ],
  briefing: {
    headline: "Exits are orderly; the handovers are the open item",
    intro:
      "Three leaders need review and two exits are in progress. One handover has no named owner.",
    kv: [
      { k: "Strongest signal", v: "Exit interviews completed, 2 of 2" },
      { k: "Weakest signal", v: "Knowledge transfer plans signed off, 1 of 2" },
      { k: "Evidence base", v: "9 assessments, 2 exit records" },
    ],
    context:
      "Both departures sit in teams with a ready successor, so continuity is intact. The exposure is in what leaves with the role, not who fills it.",
    risk: {
      severity: "Low",
      title: "Knowledge transfer incomplete",
      description: "One of two handovers has no named owner.",
    },
    kpi: { atRisk: "3", highPotential: "2", assessments: "9" },
  },
  orgHealth: { atRisk: 3, developing: 8, onTrack: 29, noData: 0 },
  talent: [
    { role: "Director", ready: "3 of 8", note: "One succession in progress" },
    { role: "Senior manager", ready: "5 of 12", note: "Two ready successors named" },
    { role: "Team leader", ready: "9 of 20", note: "Handover underway" },
  ],
  workforce: [
    { label: "Exits this quarter", value: "2", note: "Both voluntary" },
    { label: "Handovers owned", value: "1 of 2", note: "One without a named owner" },
    { label: "Internal replacements", value: "2", note: "Both from the ready bench" },
  ],
  wellbeing: {
    engagers: 72,
    stretched: 27,
    stall: 33,
    delegation: 41,
    friction: 14,
    energy: series(64, 0.4, 3),
    confidenceTrend: series(66, 0.4, 3),
    overload: { low: 60, moderate: 29, high: 11 },
  },
};

export const STAGE_DATA = {
  all: ALL,
  attraction: ATTRACTION,
  onboarding: ONBOARDING,
  development: DEVELOPMENT,
  performance: PERFORMANCE,
  transition: TRANSITION,
  retention: RETENTION,
  separation: SEPARATION,
};

export const STAGE_LABEL = (id) =>
  id === "all" ? "All stages" : STAGES.find((s) => s.id === id)?.label || "All stages";
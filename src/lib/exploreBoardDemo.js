// Single source of truth for the public /explore board walkthrough.
//
// The walkthrough follows one frontline employee's data from a daily check-in
// through the manager and director reads, into the year's evidence, recognition
// and the onboarding journey. Every screen mirrors the working app; the demo
// content lives here so it can be kept current in one place.
//
// When a screen in the app changes, update the matching block below and bump
// DEMO_VERSION. See docs/explore-demo-maintenance.md.

export const DEMO_VERSION = "2026.12.02";

// The same hero artwork the product uses on Lead and Perform, one per act, so
// the walkthrough has the app's variety rather than one repeated band.
export const HEROES = {
  hierarchy: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/7f470d80f_generated_image.png",
  frontline: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/d2fa683b8_generated_5529b01b.png",
  upward: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/943de1ed8_generated_image.png",
  evidence: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/98e4a2045_generated_image.png",
  milestones: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/014b73132_generated_image.png",
  academy: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/273aaaa71_generated_image.png",
};

export const DEMO_SOURCE_MAP = [
  { screen: "App shell + navigation", mirrors: "MVPLayout (sidebar, Administration group, footer)" },
  { screen: "Org chart", mirrors: "TeamHierarchyView (same component, demo nodes)" },
  { screen: "Daily check-in", mirrors: "MorningCheckIn — measures + operational KPI questions" },
  { screen: "Team read", mirrors: "Perform — My team scope, TeamMemberRow, pulse and outcome tiles" },
  { screen: "Year of evidence", mirrors: "Perform — review history + KPI record + check-in trend" },
  { screen: "Recognition", mirrors: "Develop — Achievements / EarnedBadgesCard + milestone thresholds" },
  { screen: "Onboarding journey", mirrors: "Develop — journey module, knowledge check, Atreus practice" },
];

export const ACTS = [
  {
    id: "hierarchy",
    n: 1,
    nav: "Lead",
    short: "Hierarchy",
    label: "Who sees what",
    outcome: "Every level sees the decision it owns — and nothing more.",
    sub: "Start at the org chart. The board should understand the shape of visibility before they see a single number.",
    proof: "Visibility is designed per level: frontline detail stays with the manager, directors read the rollup, the COO reads movement.",
  },
  {
    id: "frontline",
    n: 2,
    nav: "Lead",
    short: "Frontline",
    label: "A day at the frontline",
    outcome: "A frontline day becomes a record, not a recollection.",
    sub: "Marcus Bell, Logistics Associate on the Orion account, records his morning: wellbeing and the operational questions Go Flat Bridge wrote.",
    proof: "The same forty seconds produce the operational numbers, the wellbeing signal and the daily attendance check — no spreadsheet, no recall.",
  },
  {
    id: "upward",
    n: 3,
    nav: "Perform",
    short: "Up the line",
    label: "Up the line",
    outcome: "The manager sees the day. The director sees the pattern.",
    sub: "The same check-in, read at two levels. Switch the scope to see what changes — and what deliberately does not.",
    proof: "Managers act on people; directors act on the system. Neither is handed a wall of individual detail they cannot use.",
  },
  {
    id: "evidence",
    n: 4,
    nav: "Perform",
    short: "The year",
    label: "The year, not the moment",
    outcome: "A review should read the year, not the last three weeks.",
    sub: "The record that builds up around Marcus — quantitative and qualitative — and the recency bias it removes from the March review.",
    proof: "Frequent evidence turns an annual judgement into a reading of the record, which is the fairness argument Go Flat Bridge is selling.",
  },
  {
    id: "milestones",
    n: 5,
    nav: "Develop",
    short: "Recognition",
    label: "Recognition that fits the role",
    outcome: "Recognition without turning the floor into a contest.",
    sub: "Milestones per role and per person — 50 loads, a clean attendance month, an academy module finished — instead of one leaderboard everyone is measured against.",
    proof: "Progress is recognised against the person's own work and role, so a customer-care associate is never ranked against a loader.",
  },
  {
    id: "academy",
    n: 6,
    nav: "Develop",
    short: "Academy",
    label: "Flatbridge Academy",
    outcome: "Onboarding that ends in capability, not a completion tick.",
    sub: "The two-week boot camp as a journey: watch, check, practise with Atreus — recorded against the person's development record.",
    proof: "Learning is tied to the work and to the record the review will read, with external completions shown honestly as a manual step today.",
  },
];

// ── The organisation ────────────────────────────────────────────────────────
// Node shape matches TeamHierarchyView exactly, so the real component renders it.

export const HIERARCHY = [
  {
    email: "yhan@gofb.com",
    full_name: "Yhan Hendricks",
    current_role: "Chief Operating Officer",
    parent_email: null,
    depth: 0,
    report_count: 1,
    at_risk: false,
    goals: { completed: 4, total: 5 },
    assessment_pct: 84,
    checkins: 24,
    level: "super",
  },
  {
    email: "andre@gofb.com",
    full_name: "Andre Whitfield",
    current_role: "Director of Operations",
    parent_email: "yhan@gofb.com",
    depth: 1,
    report_count: 2,
    at_risk: false,
    goals: { completed: 3, total: 4 },
    assessment_pct: 79,
    checkins: 21,
    level: "director",
  },
  {
    email: "ebony@gofb.com",
    full_name: "Ebony Clarke",
    current_role: "Operations Manager · Orion",
    parent_email: "andre@gofb.com",
    depth: 2,
    report_count: 2,
    at_risk: false,
    goals: { completed: 5, total: 6 },
    assessment_pct: 81,
    checkins: 23,
    level: "manager",
  },
  {
    email: "dominic@gofb.com",
    full_name: "Dominic Reyes",
    current_role: "Operations Manager · Healthcare",
    parent_email: "andre@gofb.com",
    depth: 2,
    report_count: 1,
    at_risk: true,
    goals: { completed: 2, total: 5 },
    assessment_pct: 62,
    checkins: 9,
    level: "manager",
  },
  {
    email: "orion@gofb.com",
    full_name: "Orion Pace",
    current_role: "Shift Supervisor · Orion",
    parent_email: "ebony@gofb.com",
    depth: 3,
    report_count: 2,
    at_risk: false,
    goals: { completed: 4, total: 5 },
    assessment_pct: 74,
    checkins: 20,
    level: "submanager",
  },
  {
    email: "priya@gofb.com",
    full_name: "Priya Raman",
    current_role: "Customer Care Associate",
    parent_email: "ebony@gofb.com",
    depth: 3,
    report_count: 0,
    at_risk: false,
    goals: { completed: 3, total: 3 },
    assessment_pct: 71,
    checkins: 19,
    level: "frontline",
  },
  {
    email: "tasha@gofb.com",
    full_name: "Tasha Boone",
    current_role: "Shift Supervisor · Healthcare",
    parent_email: "dominic@gofb.com",
    depth: 3,
    report_count: 1,
    at_risk: false,
    goals: { completed: 3, total: 4 },
    assessment_pct: 69,
    checkins: 15,
    level: "submanager",
  },
  {
    email: "marcus@gofb.com",
    full_name: "Marcus Bell",
    current_role: "Logistics Associate · Orion",
    parent_email: "orion@gofb.com",
    depth: 4,
    report_count: 0,
    at_risk: false,
    goals: { completed: 3, total: 4 },
    assessment_pct: 68,
    checkins: 22,
    level: "frontline",
  },
  {
    email: "lena@gofb.com",
    full_name: "Lena Ortiz",
    current_role: "Logistics Associate · Orion",
    parent_email: "orion@gofb.com",
    depth: 4,
    report_count: 0,
    at_risk: true,
    goals: { completed: 1, total: 4 },
    assessment_pct: null,
    checkins: 6,
    level: "frontline",
  },
  {
    email: "devon@gofb.com",
    full_name: "Devon Price",
    current_role: "Logistics Associate · Healthcare",
    parent_email: "tasha@gofb.com",
    depth: 4,
    report_count: 0,
    at_risk: false,
    goals: { completed: 2, total: 4 },
    assessment_pct: 64,
    checkins: 14,
    level: "frontline",
  },
];

export const LEVELS = [
  {
    id: "super",
    label: "Super user",
    person: "Yhan Hendricks",
    role: "Chief Operating Officer",
    sees: [
      "Movement across every account: participation, load, wellbeing trend",
      "Where a manager's tree is drifting before it becomes a resignation",
      "The cost of turnover and the bench behind each critical role",
    ],
    notSees: [
      "An individual's check-in answers",
      "A manager's private conversations with Atreus",
    ],
  },
  {
    id: "director",
    label: "Director",
    person: "Andre Whitfield",
    role: "Director of Operations",
    sees: [
      "Each manager's team rolled up: participation, KPI pace, flagged people",
      "Which managers are acting on their flags and which are not",
      "Account-level patterns across Orion and Healthcare",
    ],
    notSees: [
      "Every frontline day, person by person",
      "Wellbeing answers as text",
    ],
  },
  {
    id: "manager",
    label: "Manager",
    person: "Ebony Clarke",
    role: "Operations Manager · Orion",
    sees: [
      "Today's participation across her team, by person",
      "Each person's operational KPIs and wellbeing score",
      "Who is flagged, and the evidence behind the flag",
    ],
    notSees: [
      "Another manager's team",
      "Anything above her own reporting line",
    ],
  },
  {
    id: "submanager",
    label: "Sub-manager",
    person: "Orion Pace",
    role: "Shift Supervisor · Orion",
    sees: [
      "The shift roster and who has checked in today",
      "Loads and timeliness for the people on his shift",
      "A nudge when someone has gone quiet",
    ],
    notSees: [
      "Wellbeing answers as text",
      "Review content or pay decisions",
    ],
  },
  {
    id: "frontline",
    label: "Frontline",
    person: "Marcus Bell",
    role: "Logistics Associate · Orion",
    sees: [
      "Their own record: check-ins, loads, milestones",
      "Their own development journey and what comes next",
      "What their manager can and cannot see",
    ],
    notSees: [
      "A peer's answers or scores",
      "Anything from another team",
    ],
  },
];

// Rows are the kinds of data; each level reads it as own / team / rollup / none.
export const VISIBILITY = {
  columns: ["frontline", "submanager", "manager", "director", "super"],
  rows: [
    {
      label: "Own check-in & wellbeing answers",
      values: { frontline: "own", submanager: "own", manager: "own", director: "own", super: "own" },
    },
    {
      label: "Team wellbeing scores",
      values: { frontline: "none", submanager: "team", manager: "team", director: "rollup", super: "rollup" },
    },
    {
      label: "Operational KPIs (loads, calls)",
      values: { frontline: "own", submanager: "team", manager: "team", director: "rollup", super: "rollup" },
    },
    {
      label: "Attendance & timeliness",
      values: { frontline: "own", submanager: "team", manager: "team", director: "rollup", super: "rollup" },
    },
    {
      label: "Learning & development record",
      values: { frontline: "own", submanager: "own", manager: "team", director: "rollup", super: "rollup" },
    },
    {
      label: "Performance review evidence",
      values: { frontline: "own", submanager: "none", manager: "team", director: "rollup", super: "rollup" },
    },
  ],
};

// ── A frontline morning ─────────────────────────────────────────────────────

export const FRONTLINE = {
  person: "Marcus Bell",
  role: "Logistics Associate · Orion",
  date: "Tuesday, December 2",
  measures: [
    { key: "energy", label: "Energy", low: "Drained", high: "Charged", start: 4 },
    { key: "load", label: "Load", low: "Light", high: "Overwhelming", start: 3 },
    { key: "focus", label: "Clarity of focus", low: "Scattered", high: "Sharp", start: 4 },
  ],
  kpis: [
    {
      key: "loads",
      question: "How many loads did you complete yesterday?",
      unit: "loads",
      value: 7,
      target: 6,
      note: "Target for a Tuesday on Orion",
    },
    {
      key: "interactions",
      question: "How many customer interactions did you handle?",
      unit: "calls",
      value: 12,
      target: 10,
      note: "Customer-facing time",
    },
    {
      key: "blocked",
      question: "Was any work blocked by something outside your control?",
      unit: "",
      value: "No",
      target: null,
      note: "Escalation signal for the supervisor",
    },
  ],
  attendance: {
    source: "Homebase",
    status: "planned",
    detail: "Clocked in 6:58am · scheduled 7:00am",
  },
  recorded: [
    "Wellbeing scores: energy 4, load 3, focus 4",
    "Operational answers: 7 loads, 12 interactions, nothing blocked",
    "Timestamped against the Orion shift and the Tuesday target",
  ],
};

// ── The manager's read, and the director's ──────────────────────────────────

export const TEAM_MEMBERS = [
  {
    id: "tm-marcus",
    full_name: "Marcus Bell",
    email: "marcus@gofb.com",
    current_role: "Logistics Associate · Orion",
    goals: { completed: 3, total: 4, in_progress: 1, avg_progress: 72 },
    assessments: { latest_overall_pct: 68, count: 1 },
    journeys: { in_progress: 1, completed: 0 },
    checkins: { submitted_count: 22 },
    learner_progress: { completed: 2 },
    kpis: [
      { id: "k1", title: "Loads completed", current_value: 78, target_value: 100, unit: "", progress: 78 },
      { id: "k2", title: "Customer interactions", current_value: 214, target_value: 300, unit: "", progress: 71 },
    ],
  },
  {
    id: "tm-lena",
    full_name: "Lena Ortiz",
    email: "lena@gofb.com",
    current_role: "Logistics Associate · Orion",
    goals: { completed: 1, total: 4, in_progress: 2, avg_progress: 38 },
    assessments: { latest_overall_pct: null, count: 0 },
    journeys: { in_progress: 0, completed: 0 },
    checkins: { submitted_count: 6 },
    learner_progress: { completed: 0 },
    kpis: [{ id: "k3", title: "Loads completed", current_value: 31, target_value: 100, unit: "", progress: 31 }],
  },
  {
    id: "tm-priya",
    full_name: "Priya Raman",
    email: "priya@gofb.com",
    current_role: "Customer Care Associate",
    goals: { completed: 3, total: 3, in_progress: 0, avg_progress: 100 },
    assessments: { latest_overall_pct: 71, count: 1 },
    journeys: { in_progress: 1, completed: 1 },
    checkins: { submitted_count: 19 },
    learner_progress: { completed: 4 },
    kpis: [
      { id: "k4", title: "Customer interactions", current_value: 340, target_value: 500, unit: "", progress: 68 },
    ],
  },
  {
    id: "tm-orion",
    full_name: "Orion Pace",
    email: "orion@gofb.com",
    current_role: "Shift Supervisor · Orion",
    goals: { completed: 4, total: 5, in_progress: 1, avg_progress: 80 },
    assessments: { latest_overall_pct: 74, count: 1 },
    journeys: { in_progress: 1, completed: 0 },
    checkins: { submitted_count: 20 },
    learner_progress: { completed: 3 },
    kpis: [
      { id: "k5", title: "Shift on-time starts", current_value: 18, target_value: 20, unit: "", progress: 90 },
    ],
  },
];

export const TEAM_READ = {
  manager: {
    person: "Ebony Clarke",
    role: "Operations Manager · Orion",
    pulse: {
      headline: "The shift is steady; one person has gone quiet.",
      body: "Participation is 4 of 5 today. Loads are ahead of target for the week. Lena has checked in twice in nine days — that is the conversation for this morning, not a performance note.",
      stats: [
        { label: "Checked in today", value: "4/5" },
        { label: "Avg energy", value: "3.6" },
        { label: "Loads this week", value: "112" },
        { label: "Flagged", value: "1" },
      ],
    },
    tiles: [
      { label: "Goals complete", value: "73%", hint: "11 of 15" },
      { label: "Check-ins", value: "80%", hint: "of people this week" },
      { label: "Assessments", value: "75%", hint: "have a scored assessment" },
      { label: "At risk", value: "1", hint: "person with gaps" },
    ],
  },
  director: {
    person: "Andre Whitfield",
    role: "Director of Operations",
    pulse: {
      headline: "Orion is holding. Healthcare is drifting.",
      body: "Orion's participation and load pace are inside range. Dominic's tree has run at 38% participation for three weeks and two people have no assessment on file — that is a manager conversation, not a frontline one.",
      stats: [
        { label: "Accounts", value: "2" },
        { label: "Participation", value: "71%" },
        { label: "Loads / day", value: "96" },
        { label: "Managers flagged", value: "1" },
      ],
    },
    managers: [
      { name: "Ebony Clarke", team: "Orion · 5 people", participation: 80, loadPace: "Ahead", flagged: 1, tone: "green" },
      { name: "Dominic Reyes", team: "Healthcare · 4 people", participation: 38, loadPace: "Behind", flagged: 2, tone: "amber" },
    ],
  },
};

// ── A year of evidence ──────────────────────────────────────────────────────

export const EVIDENCE = {
  person: "Marcus Bell",
  period: "January – December 2026",
  timeline: [
    { when: "Jan 12", kind: "checkin", title: "First check-in", detail: "Energy 3 · load 4 · focus 3" },
    { when: "Mar 3", kind: "kpi", title: "25 loads", detail: "First milestone threshold reached" },
    { when: "Jun 4", kind: "note", title: "Manager observation", detail: "“Handled the Orion delay without escalating. Told the client what he knew and when he would know more.” — Orion Pace" },
    { when: "Sep 18", kind: "learning", title: "Academy module complete", detail: "Handling a delayed load — video, knowledge check, Atreus practice" },
    { when: "Nov 14", kind: "milestone", title: "50 loads", detail: "Recognised on his profile and on the shift board" },
    { when: "Nov 28", kind: "kpi", title: "7 loads in a day", detail: "One of six days above target this quarter" },
    { when: "Dec 2", kind: "checkin", title: "Today's check-in", detail: "Energy 4 · load 3 · focus 4 — 22nd check-in this quarter" },
  ],
  totals: [
    { label: "Check-ins", value: "42", hint: "this year" },
    { label: "Loads", value: "78", hint: "of 100 annual" },
    { label: "Manager notes", value: "3", hint: "qualitative" },
    { label: "Learning", value: "2", hint: "modules complete" },
  ],
  trend: [
    { month: "Jan", energy: 3.1, loads: 4 },
    { month: "Mar", energy: 3.3, loads: 5 },
    { month: "May", energy: 3.2, loads: 6 },
    { month: "Jul", energy: 3.6, loads: 6 },
    { month: "Sep", energy: 3.8, loads: 7 },
    { month: "Nov", energy: 3.9, loads: 7 },
  ],
  comparison: {
    without: [
      "Five recollections, written in March",
      "The most recent incident weighs the most",
      "A quiet month looks the same as a bad one",
      "The manager's mood that week is the tiebreak",
    ],
    with: [
      "42 check-ins, timestamped across the year",
      "Loads, interactions and attendance on the same record",
      "Qualitative notes dated beside the numbers they explain",
      "The review reads a trend, not a feeling",
    ],
  },
  reviewUses: [
    { title: "Prepare the March review", detail: "The record is already assembled — the conversation starts from evidence, not memory." },
    { title: "Target the development", detail: "Two modules and one practice flow assigned against the gap the record shows." },
    { title: "Recognise the sustained year", detail: "78 loads and a clean attendance quarter are visible without anyone campaigning for them." },
  ],
};

// ── Recognition ─────────────────────────────────────────────────────────────

export const MILESTONES = {
  ladder: [
    { threshold: "25 loads", when: "Mar 3", status: "earned" },
    { threshold: "50 loads", when: "Nov 14", status: "earned" },
    { threshold: "100 loads", when: "78 of 100", status: "in_progress" },
  ],
  badges: [
    { name: "First 50 Loads", detail: "Earned Nov 14", tone: "violet" },
    { name: "Perfect Attendance · October", detail: "Earned Nov 1", tone: "emerald" },
    { name: "Academy · Delayed Load", detail: "Earned Sep 18", tone: "blue" },
    { name: "10-day check-in streak", detail: "Earned Oct 22", tone: "amber" },
  ],
  roleExamples: [
    {
      role: "Logistics Associate",
      person: "Marcus Bell",
      measure: "Loads completed",
      progress: "78 / 100",
      pct: 78,
      note: "Annual threshold proposed by Go Flat Bridge; not yet a committed reward.",
    },
    {
      role: "Customer Care Associate",
      person: "Priya Raman",
      measure: "Customer interactions",
      progress: "340 / 500",
      pct: 68,
      note: "A different measure for a different job — nobody is ranked across roles.",
    },
  ],
  principles: [
    "Milestones are set per role, against the person's own work.",
    "A leaderboard exists in the product but is off by default — it is a choice, not the model.",
    "Thresholds and rewards are Go Flat Bridge's to set; the platform records and recognises.",
  ],
};

// ── Flatbridge Academy ──────────────────────────────────────────────────────

export const ACADEMY = {
  journey: "Flatbridge Academy · Week 1 boot camp",
  assigned: "Assigned by HR · due in 9 days",
  modules: [
    { title: "Welcome to the Flatbridge way", kind: "Video · 4 min", status: "done" },
    { title: "Safety on the floor", kind: "Video + knowledge check", status: "done" },
    { title: "Handling a delayed load", kind: "Video · knowledge check · Atreus practice", status: "current" },
    { title: "IT and logistics basics", kind: "Video + knowledge check", status: "locked" },
    { title: "Pre-employment documents", kind: "Approval gate · tracked manually today", status: "locked" },
  ],
  lesson: {
    title: "Handling a delayed load",
    minutes: 6,
    video: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/741bf3823_generated_image.png",
    body: [
      "A delay is rarely the problem. What the client hears next is.",
      "Tell them what you know, tell them what you don't, and give them the next time you will speak. Then keep that time.",
    ],
    check: {
      question: "The truck is two hours late and the client is asking now. What do you say first?",
      options: [
        "“It's coming, I'll let you know.”",
        "“It's two hours late. I don't have a new ETA yet — I'll call you at 2pm with one.”",
        "“That's the carrier's issue, not ours.”",
      ],
      correct: 1,
      feedback: "Specific, honest about what is unknown, and it puts a time on the next contact. That is the Flatbridge way.",
    },
    practice: {
      opener: "You've watched the module. Let's run the conversation — I'll be the client who has been waiting since 9am.",
      turns: [
        { from: "atreus", text: "“I've been waiting since nine. Where is my load?”" },
        { from: "you", text: "“It's two hours behind. I don't have a firm ETA yet, and I'd rather tell you that than guess. I'll call you at 2pm with one.”" },
        { from: "atreus", text: "“And if it's late again at 2pm?”" },
        { from: "you", text: "“Then I call you at 2pm anyway, tell you what I know, and give you the next time.”" },
        { from: "atreus", text: "Good. You kept the promise small enough to keep. That is the whole skill — the rest is repetition." },
      ],
    },
  },
  completion: "Recorded against the onboarding journey and the development record the March review will read.",
};

// ── Honesty about data sources ──────────────────────────────────────────────

export const DATA_SOURCES = [
  { name: "Daily check-ins", status: "live", detail: "Captured in the app, Teams or email." },
  { name: "Operational KPIs", status: "live", detail: "Answered in the check-in today; API-fed later." },
  { name: "Homebase attendance", status: "planned", detail: "API being evaluated. A two-week test was proposed before it is shown as live." },
  { name: "External course completions", status: "manual", detail: "Alison and similar providers need a weekly completion report uploaded today." },
  { name: "Teams delivery", status: "pilot", detail: "Atreus in Teams is being set up with Go Flat Bridge's tenant." },
];

export const STATUS_TONE = {
  live: { label: "Live", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  pilot: { label: "In pilot", className: "bg-blue-50 text-blue-700 border-blue-200" },
  manual: { label: "Manual step", className: "bg-amber-50 text-amber-700 border-amber-200" },
  planned: { label: "Planned", className: "bg-slate-100 text-slate-600 border-slate-200" },
};
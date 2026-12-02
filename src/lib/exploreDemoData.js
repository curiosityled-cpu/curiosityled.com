// Single source of truth for the public /explore board demo.
// Everything a visitor sees lives here. All people, numbers and events are
// fictional: nothing on this page reads or writes app records.

export const DEMO_VERSION = "2026.12.01";

export const DEMO_ORG = {
  name: "Go Flat Bridge",
  unit: "Operations",
  people: 84,
  sites: 2,
};

// Hero artwork reused from the working app so the demo reads as the same product.
export const HERO_IMAGES = {
  lead: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/d2fa683b8_generated_5529b01b.png",
  perform: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/741bf3823_generated_image.png",
  develop: "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5365205b0_generated_image.png",
};

// ── The operating hierarchy Yhan described on the call ──────────────────────
export const HIERARCHY = [
  {
    id: "super",
    level: "Super user",
    person: "Andre Whitfield",
    initials: "AW",
    title: "Chief Operating Officer",
    scope: "Whole organization",
    people: 84,
    sees: [
      "Every team, rolled up to one page",
      "Which shift needs attention this week",
      "One operating rhythm across both sites",
    ],
    staysLocal: [
      "Individual check-in notes",
      "Atreus conversations",
    ],
  },
  {
    id: "director",
    level: "Director",
    person: "Yhan Hendricks",
    initials: "YH",
    title: "Director of Operations",
    scope: "Operations",
    people: 34,
    sees: [
      "Each manager's team, side by side",
      "Check-in participation by shift",
      "Where a review is waiting on a manager",
    ],
    staysLocal: [
      "What people write in private notes",
      "Frontline conversations with Atreus",
    ],
  },
  {
    id: "manager",
    level: "Manager",
    person: "Orion Blake",
    initials: "OB",
    title: "Operations Manager",
    scope: "Client accounts",
    people: 12,
    sees: [
      "Daily activity across their supervisors",
      "Each person's week at a glance",
      "Milestones earned on their teams",
    ],
    staysLocal: ["Private notes staff keep to themselves"],
  },
  {
    id: "submanager",
    level: "Sub-manager",
    person: "Marcus Reed",
    initials: "MR",
    title: "Shift Supervisor",
    scope: "Shift A",
    people: 5,
    sees: [
      "Who has checked in today",
      "Loads, calls and escalations per person",
      "Wellbeing trend for the shift",
    ],
    staysLocal: ["What staff write in their private notes"],
  },
  {
    id: "staff",
    level: "Frontline",
    person: "Ebony Carter",
    initials: "EC",
    title: "Logistics Associate",
    scope: "Own record",
    people: 1,
    sees: [
      "Their own check-ins and record",
      "Their milestones and development",
      "What their supervisor can see",
    ],
    staysLocal: ["Nothing shared beyond what they submit"],
  },
];

// ── The five seats a visitor can take ───────────────────────────────────────
export const ROLES = [
  {
    id: "staff",
    label: "Frontline staff",
    person: "Ebony Carter",
    initials: "EC",
    title: "Logistics Associate · Shift A",
    nav: "staff",
    blurb: "Logs the day in about a minute, and owns the record it builds.",
    focus: "Check-in · milestones · Academy",
  },
  {
    id: "submanager",
    label: "Sub-manager",
    person: "Marcus Reed",
    initials: "MR",
    title: "Shift Supervisor · Shift A",
    nav: "staff",
    blurb: "Sees the shift today, and where someone needs a conversation.",
    focus: "Team today · recognition · growth",
  },
  {
    id: "manager",
    label: "Manager",
    person: "Orion Blake",
    initials: "OB",
    title: "Operations Manager · Client accounts",
    nav: "staff",
    blurb: "Runs several shifts, and is measured on the same record as the team.",
    focus: "Team today · evidence · director view",
  },
  {
    id: "director",
    label: "Director",
    person: "Yhan Hendricks",
    initials: "YH",
    title: "Director of Operations",
    nav: "admin",
    blurb: "Reads the operation as a whole, without reading everyone's notes.",
    focus: "Hierarchy · rollup · what is planned",
  },
  {
    id: "super",
    label: "Super user",
    person: "Andre Whitfield",
    initials: "AW",
    title: "Chief Operating Officer",
    nav: "admin",
    blurb: "One page for the whole organization, and one operating rhythm.",
    focus: "Whole org · rollup · planned integrations",
  },
];

// ── The guided story, in Yhan's order, per seat ─────────────────────────────
export const STORIES = {
  staff: [
    {
      id: "day",
      view: "checkin",
      nav: "Lead",
      label: "Your day",
      title: "Two minutes at the start of a shift",
      narrative:
        "Ebony opens Lead on her phone, logs three operational numbers and how the day actually felt. Nothing is written about her by somebody else.",
    },
    {
      id: "record",
      view: "evidence",
      nav: "Perform",
      label: "Your record",
      title: "The year builds itself",
      narrative:
        "Every check-in adds a line to a record Ebony owns. By March, the review is a conversation about the year, not about how someone remembers her.",
    },
    {
      id: "recognition",
      view: "recognition",
      nav: "Perform",
      label: "Recognition",
      title: "Fifty loads is a milestone, not a ranking",
      narrative:
        "Ebony crosses 50 loads and the badge lands on her profile. Her supervisor sees it beside her name. Nobody had to be ranked against the next dock.",
    },
    {
      id: "growth",
      view: "academy",
      nav: "Develop",
      label: "Growth",
      title: "Flatbridge Academy, week one",
      narrative:
        "The two-week boot camp lives in Develop as a journey: a short lesson, a knowledge check, then a practice conversation with Atreus.",
    },
    {
      id: "up",
      view: "rollup",
      nav: "Perform",
      label: "What goes up",
      title: "What your manager sees, and what they do not",
      narrative:
        "Marcus sees that Ebony checked in and how her week is trending. He does not see her private notes. Yhan sees the shift, rolled up.",
    },
  ],

  submanager: [
    {
      id: "today",
      view: "team",
      nav: "Perform",
      label: "Team today",
      title: "Five people, one screen",
      narrative:
        "Marcus starts in Perform: who has checked in, who has not, and where the week is drifting. The detail stays at his level.",
    },
    {
      id: "evidence",
      view: "evidence",
      nav: "Perform",
      label: "Evidence",
      title: "Evidence, not impressions",
      narrative:
        "A supervisor's note sits beside the numbers. Both are dated, both are part of the year, and neither is a substitute for the other.",
    },
    {
      id: "recognition",
      view: "recognition",
      nav: "Perform",
      label: "Recognition",
      title: "Recognition that fits the role",
      narrative:
        "A dock associate and a care associate are not compared on loads. Each has milestones that match the work they actually do.",
    },
    {
      id: "growth",
      view: "academy",
      nav: "Develop",
      label: "Growth",
      title: "Growing the people on the shift",
      narrative:
        "Marcus assigns the Academy journey and signs it off. The learning record follows the person, not the shift.",
    },
    {
      id: "up",
      view: "rollup",
      nav: "Perform",
      label: "What goes up",
      title: "What Orion sees above you",
      narrative:
        "Orion reads the shift as a whole: participation, wellbeing trend, and where a conversation is overdue. Not the individual notes.",
    },
  ],

  manager: [
    {
      id: "today",
      view: "team",
      nav: "Perform",
      label: "Team today",
      title: "Several shifts, one view",
      narrative:
        "Orion reads daily activity across his supervisors, and is measured on the same record as the people below him.",
    },
    {
      id: "evidence",
      view: "evidence",
      nav: "Perform",
      label: "Evidence",
      title: "A year of evidence, not one week",
      narrative:
        "When March comes, the review opens with 46 check-ins and 312 loads, not with the last thing that happened.",
    },
    {
      id: "recognition",
      view: "recognition",
      nav: "Perform",
      label: "Recognition",
      title: "Recognition that does not pick favourites",
      narrative:
        "Milestones are personal and role-appropriate. A leaderboard exists, but it is not the default and not the pitch.",
    },
    {
      id: "growth",
      view: "academy",
      nav: "Develop",
      label: "Growth",
      title: "Development that reaches the work",
      narrative:
        "Academy modules end in a practice conversation, so a new supervisor rehearses the hard part before they meet it on the dock.",
    },
    {
      id: "up",
      view: "rollup",
      nav: "Perform",
      label: "What goes up",
      title: "What reaches your director",
      narrative:
        "Yhan sees the operation rolled up. He can tell a shift needs attention without reading one person's week.",
    },
  ],

  director: [
    {
      id: "hierarchy",
      view: "hierarchy",
      nav: "Perform",
      label: "Hierarchy",
      title: "Start with the org chart",
      narrative:
        "Every level has its own view. The question a board asks is not whether the data exists, but who is allowed to read it.",
    },
    {
      id: "rollup",
      view: "rollup",
      nav: "Perform",
      label: "The rollup",
      title: "What reaches you, and what does not",
      narrative:
        "You get participation, trend and attention. You do not get the transcript. That line is the reason people answer honestly.",
    },
    {
      id: "evidence",
      view: "evidence",
      nav: "Perform",
      label: "Evidence",
      title: "A fairer review, by construction",
      narrative:
        "Recency bias is not solved by training managers. It is solved by having 46 dated data points instead of one memory.",
    },
    {
      id: "recognition",
      view: "recognition",
      nav: "Perform",
      label: "Recognition",
      title: "Recognition that survives scale",
      narrative:
        "Milestones are per person and per role, so a recognition programme still means something at 84 people and at 840.",
    },
    {
      id: "growth",
      view: "academy",
      nav: "Develop",
      label: "Development",
      title: "Flatbridge Academy",
      narrative:
        "The boot camp, the baseline IT and logistics training, and the practice conversations all sit in one journey.",
    },
    {
      id: "planned",
      view: "planned",
      nav: "Perform",
      label: "What is next",
      title: "Attendance, and what is honestly planned",
      narrative:
        "Homebase attendance is the missing third measure. It is labelled planned here because it is not connected yet.",
    },
  ],

  super: [
    {
      id: "hierarchy",
      view: "hierarchy",
      nav: "Perform",
      label: "The organization",
      title: "One organization, five levels of visibility",
      narrative:
        "Super user, director, manager, sub-manager, frontline. Each level sees what it needs to act, and nothing more.",
    },
    {
      id: "rollup",
      view: "rollup",
      nav: "Perform",
      label: "Operating rhythm",
      title: "One rhythm across both sites",
      narrative:
        "The same check-in, the same questions, the same review calendar. The operating manual and the platform say the same thing.",
    },
    {
      id: "evidence",
      view: "evidence",
      nav: "Perform",
      label: "Evidence",
      title: "Quantitative and qualitative, together",
      narrative:
        "Loads and calls sit beside a supervisor's observation. Neither one alone is a performance record.",
    },
    {
      id: "recognition",
      view: "recognition",
      nav: "Perform",
      label: "Recognition",
      title: "Recognition without a single winner",
      narrative:
        "Non-monetary milestones, earned per person. The thresholds and rewards shown here are illustrative, not agreed.",
    },
    {
      id: "growth",
      view: "academy",
      nav: "Develop",
      label: "Development",
      title: "Academy as the growth engine",
      narrative:
        "Tiers, a two-week boot camp, and role-specific paths. Development is the reason people stay, not a compliance checkbox.",
    },
    {
      id: "planned",
      view: "planned",
      nav: "Perform",
      label: "What is next",
      title: "What is live, and what is planned",
      narrative:
        "Attendance and external course completion are the two honest gaps. Both are labelled as such.",
    },
  ],
};

// ── Shift A roster ─────────────────────────────────────────────────────────
export const SHIFT_ROSTER = [
  {
    name: "Ebony Carter",
    initials: "EC",
    role: "Logistics Associate",
    status: "Checked in",
    time: "6:12 am",
    tone: "green",
    badges: ["50 loads"],
    loads: 52,
  },
  {
    name: "Luis Mendez",
    initials: "LM",
    role: "Logistics Associate",
    status: "Checked in",
    time: "6:04 am",
    tone: "green",
    badges: [],
    loads: 38,
  },
  {
    name: "Priya Shah",
    initials: "PS",
    role: "Customer Care Associate",
    status: "Checked in",
    time: "7:40 am",
    tone: "green",
    badges: ["30-day streak"],
    loads: 0,
  },
  {
    name: "Dev Patel",
    initials: "DP",
    role: "Logistics Associate",
    status: "Not yet",
    time: "—",
    tone: "amber",
    badges: [],
    loads: 41,
  },
  {
    name: "Ana Ortiz",
    initials: "AO",
    role: "Dock Coordinator",
    status: "Checked in",
    time: "5:58 am",
    tone: "green",
    badges: [],
    loads: 44,
  },
];

// ── The four KPI questions Yhan configured ─────────────────────────────────
export const KPI_QUESTIONS = [
  {
    id: "loads",
    label: "Loads completed",
    unit: "loads",
    question: "How many loads did you complete today?",
    hint: "Count the loads signed off at the dock.",
    start: 6,
  },
  {
    id: "calls",
    label: "Customer calls",
    unit: "calls",
    question: "How many customer calls did you handle today?",
    hint: "Include callbacks you returned.",
    start: 4,
  },
  {
    id: "escalations",
    label: "Issues escalated",
    unit: "issues",
    question: "How many issues did you escalate to a supervisor?",
    hint: "Anything you could not close yourself.",
    start: 1,
  },
  {
    id: "ontime",
    label: "On-time start",
    unit: "",
    question: "Did your shift start on time today?",
    hint: "Attendance is self-reported until Homebase is connected.",
    options: ["Yes, on time", "A few minutes late", "Significantly late"],
  },
];

export const WELLBEING_MEASURES = [
  { key: "energy", label: "Energy", low: "Drained", high: "Charged", value: 4 },
  { key: "load", label: "Load", low: "Light", high: "Overwhelming", value: 3 },
  { key: "focus", label: "Focus", low: "Scattered", high: "Sharp", value: 4 },
];

export const WEEK = [
  { day: "M", done: true },
  { day: "T", done: true },
  { day: "W", done: true },
  { day: "T", done: true },
  { day: "F", done: false, today: true },
  { day: "S", done: false },
  { day: "S", done: false },
];

// ── A year of evidence ─────────────────────────────────────────────────────
export const EVIDENCE = {
  months: [
    { month: "Dec", checkins: 14, loads: 18 },
    { month: "Jan", checkins: 17, loads: 22 },
    { month: "Feb", checkins: 18, loads: 24 },
    { month: "Mar", checkins: 16, loads: 21 },
    { month: "Apr", checkins: 19, loads: 26 },
    { month: "May", checkins: 18, loads: 25 },
    { month: "Jun", checkins: 20, loads: 28 },
    { month: "Jul", checkins: 17, loads: 24 },
    { month: "Aug", checkins: 19, loads: 29 },
    { month: "Sep", checkins: 20, loads: 31 },
    { month: "Oct", checkins: 21, loads: 33 },
    { month: "Nov", checkins: 18, loads: 31 },
  ],
  observations: [
    {
      date: "12 Nov",
      by: "Marcus Reed",
      kind: "Observation",
      text: "Covered two short-staffed shifts without being asked. Kept the dock moving through a late trailer.",
    },
    {
      date: "28 Oct",
      by: "Marcus Reed",
      kind: "Observation",
      text: "Spotted a mislabelled pallet before it left the dock. Caught it early, no client impact.",
    },
    {
      date: "3 Oct",
      by: "System",
      kind: "Milestone",
      text: "Milestone reached: 50 loads completed since joining.",
    },
  ],
  review: [
    { label: "Check-ins", value: "216" },
    { label: "Loads", value: "312" },
    { label: "Supervisor notes", value: "9" },
    { label: "Milestones", value: "2" },
  ],
};

// ── Milestones ─────────────────────────────────────────────────────────────
export const MILESTONES = [
  { loads: 10, label: "First 10 loads", earned: true, note: "Earned 14 Aug" },
  { loads: 50, label: "50 loads", earned: true, note: "Earned 3 Oct", highlight: true },
  { loads: 100, label: "100 loads in a year", earned: false, note: "63 to go" },
];

export const STREAK_BADGE = { label: "30-day check-in streak", note: "Earned 21 Nov" };

// ── Flatbridge Academy ─────────────────────────────────────────────────────
export const ACADEMY = {
  name: "Flatbridge Academy",
  journey: "Week 1 of 2 · The Flatbridge way",
  assignedBy: "Yhan Hendricks",
  lesson: {
    title: "How a load moves through Flatbridge",
    minutes: 4,
    body: [
      "Every load is a promise made to a client at the moment of booking, and kept or broken at the dock. This module walks the whole path once, so the handoffs make sense before you own one.",
      "The three checks that matter: the seal at pickup, the count at the gate, and the signature at delivery. If any one of them is skipped, the load is not complete, even if the truck has left.",
      "You will be asked about this on the floor, not on a test. The knowledge check below is only there so we know what to cover in your first week.",
    ],
  },
  check: [
    {
      id: "q1",
      question: "A trailer arrives with a broken seal. What happens first?",
      options: [
        "Sign for it and note the seal later",
        "Stop the load and escalate before it is unloaded",
        "Photograph it and continue",
      ],
      correct: 1,
      feedback: "Correct. A broken seal is an escalation, not a note.",
    },
    {
      id: "q2",
      question: "When is a load counted as complete?",
      options: [
        "When the truck leaves the dock",
        "When the count matches at the gate",
        "When the delivery is signed for",
      ],
      correct: 2,
      feedback: "Correct. The signature is the completion, not the departure.",
    },
  ],
  practice: {
    title: "A client asks you to skip the safety check",
    setup:
      "It is 4:40 pm. A regular client is waiting and asks you to skip the seal check so the truck can leave before the gate closes.",
    turns: [
      {
        from: "Atreus",
        text: "Before you answer them, say out loud what the check is protecting. Not the rule. The thing it protects.",
      },
      {
        from: "You",
        text: "It protects the client from a claim they cannot win, and it protects me from signing something untrue.",
      },
      {
        from: "Atreus",
        text: "Now say the no without apologising for it, and give them the one thing you can do instead.",
      },
      {
        from: "You",
        text: "I can't release it without the check. I can call the gate and hold it for ten minutes while we run it.",
      },
      {
        from: "Atreus",
        text: "That is the sentence. Practise it once more tomorrow, and tell Marcus how the real conversation went.",
      },
    ],
  },
  signoff: {
    title: "Supervisor sign-off",
    note: "Marcus reviews the knowledge check and the practice notes, then signs the module off. Nothing is auto-approved.",
  },
  external:
    "Pre-employment documents and drug testing sit with your existing providers today. Connecting them into this journey is a later phase, not something this demo is doing.",
};

// ── Honestly labelled: planned, not live ───────────────────────────────────
export const PLANNED = [
  {
    title: "Homebase attendance",
    status: "Planned",
    detail:
      "Clock-in and on-time data pulled from Homebase and shown beside performance and wellbeing, so lateness is a fact rather than a recollection. API access is being sent over and a two-week test was proposed before it is switched on.",
    note: "Not connected in this demo.",
  },
  {
    title: "External course completion",
    status: "Interim",
    detail:
      "Academy and partner courses live outside Curiosity Led. Until a feed exists, a weekly completion report is uploaded and applied to the person's learning record.",
    note: "Manual today.",
  },
  {
    title: "Self-service question management",
    status: "In build",
    detail:
      "Administrators will add and change KPI questions without a setup step from us. Until then, questions are configured together at rollout.",
    note: "Setup-assisted today.",
  },
];
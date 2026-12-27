/**
 * First-year manager journey maps.
 *
 * Three maps, one shape: a new manager's first week, then 30, 60, 90, 180 and
 * 365 days. Each milestone says who owns it, what Curiosity Led genuinely does
 * with it, and what evidence closes it.
 *
 * The honesty is the product here. Every milestone carries one of three support
 * levels, and the employer-owned ones are labelled as such. A journey that
 * claimed the clinical competency sign-off or the client QBR would be a journey
 * a buyer stops believing in the first ten minutes.
 *
 * Content is built from published guidance (see SOURCES) and shaped into an
 * illustrative demo map — not a client's own onboarding policy.
 */

export const SUPPORT = {
  delivered: {
    key: "delivered",
    label: "Curiosity Led delivers",
    short: "Platform",
    blurb: "The platform runs this itself — the conversation, the content, the record.",
    dot: "bg-[#0202ff]",
    pill: "border-[#0202ff]/25 bg-[#0202ff]/[0.06] text-[#0202ff]",
  },
  tracked: {
    key: "tracked",
    label: "Tracked in the platform",
    short: "Tracked",
    blurb:
      "The work happens elsewhere. The platform holds the commitment, the evidence and the follow-through.",
    dot: "bg-amber-500",
    pill: "border-amber-200 bg-amber-50 text-amber-800",
  },
  linked: {
    key: "linked",
    label: "Employer-owned, linked",
    short: "Linked",
    blurb:
      "Belongs to HR, clinical education, finance or the client. The platform links it and reminds — it never claims it.",
    dot: "bg-stone-400",
    pill: "border-stone-200 bg-stone-100 text-stone-600",
  },
};

export const PHASES = [
  {
    key: "week1",
    label: "First week",
    range: "Days 1–7",
    question: "What does this person need before they can lead anything at all?",
  },
  {
    key: "d30",
    label: "Day 30",
    range: "Days 8–30",
    question: "What has to be true before anyone can judge how it is going?",
  },
  {
    key: "d60",
    label: "Day 60",
    range: "Days 31–60",
    question: "Where does the first real decision get made?",
  },
  {
    key: "d90",
    label: "Day 90",
    range: "Days 61–90",
    question: "What did the first quarter actually prove?",
  },
  {
    key: "d180",
    label: "Day 180",
    range: "Months 4–6",
    question: "Is this sustainable, or is it being carried?",
  },
  {
    key: "d365",
    label: "Day 365",
    range: "Months 7–12",
    question: "What changed, and what does the next year build on?",
  },
];

export const PROFILES = [
  {
    id: "healthco-nurse-manager",
    tenant: "HealthCo",
    tenantNote: "Hospital · clinical",
    role: "Nurse Manager",
    icon: "stethoscope",
    who: "Promoted from charge nurse. Twenty-four-hour accountability for one unit — staffing, clinical quality, patient experience, budget and a team of nurses, techs and coordinators.",
    about:
      "The hardest part of this year is not learning the unit. It is that the unit will happily keep them on the floor, and a manager who covers shifts never actually manages. The journey protects time for leading while the clinical obligations stay where they belong.",
    anchors: [
      {
        stat: "24 hours",
        note: "AONL defines the role by round-the-clock accountability, across the business, the people and the leader themselves.",
      },
      {
        stat: "Span of control",
        note: "AONL's 2024 work ties manager workload to nurse satisfaction and turnover — the first year is where that workload becomes visible.",
      },
      {
        stat: "A transition, not a promotion",
        note: "Moving from staff nurse to manager is a documented role change, and it is usually supported as neither.",
      },
    ],
    phases: {
      week1: [
        {
          title: "Unit orientation and clinical system access",
          support: "linked",
          owner: "HealthCo IT & Clinical Education",
          depends: "EMR, eMAR, scheduling and rostering systems",
          cx: "One checklist so nothing is missed, and one place to record what is still blocked — so week one is not spent chasing passwords.",
          evidence: "Access confirmed; every item on the checklist closed.",
        },
        {
          title: "Licensure, mandatory training and competency validation",
          support: "linked",
          owner: "HealthCo Clinical Education",
          depends: "LMS and competency records",
          cx: "A reminder and a record that it is done. The validation itself stays with Clinical Education and is never represented as platform evidence.",
          evidence: "Signed competency file, held outside Curiosity Led.",
        },
        {
          title: "Map the leadership chain and peer managers",
          support: "tracked",
          owner: "New manager",
          cx: "Builds the relationship map and prompts the first conversations, so the new manager is not guessing who to ask at 2am.",
          evidence: "Stakeholder map created; introductory conversations logged.",
        },
        {
          title: "Listen-only one-to-ones with every direct report",
          support: "delivered",
          owner: "New manager",
          cx: "Prep for each conversation, notes kept in one place, so the second conversation starts where the first one ended instead of starting over.",
          evidence: "First one-to-one held with each direct report.",
        },
        {
          title: "Baseline leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "A starting point across the domains that matter for the role, so growth at month twelve can be shown rather than asserted.",
          evidence: "Baseline completed; development profile generated.",
        },
        {
          title: "Set the first-week stance: learn before changing",
          support: "delivered",
          owner: "New manager",
          cx: "Names the intent for the week and starts a short daily check-in — the thing that stops a new manager rearranging a unit in week one.",
          evidence: "Intent set; daily check-ins running.",
        },
      ],
      d30: [
        {
          title: "Complete a staffing and skill-mix baseline",
          support: "tracked",
          owner: "New manager with Director",
          depends: "Scheduling and acuity data",
          cx: "Turns the numbers into one recorded baseline the year is measured against, with its source and the date it was taken.",
          evidence: "Baseline recorded with source and date.",
        },
        {
          title: "Own one full schedule cycle end to end",
          support: "tracked",
          owner: "New manager",
          depends: "Rostering system",
          cx: "Holds the commitment and the constraint that made it hard, so the conversation with the director is about evidence rather than stress.",
          evidence: "Cycle published; constraints logged.",
        },
        {
          title: "One-to-one cadence running with every direct report",
          support: "delivered",
          owner: "New manager",
          cx: "Keeps the cadence, prepares each conversation, and carries what was agreed into the next one.",
          evidence: "Cadence held for four consecutive weeks.",
        },
        {
          title: "Surface the unit's real pain points from staff",
          support: "delivered",
          owner: "New manager",
          cx: "Structured listening that turns individual complaints into a short, named pattern — without attributing anything back to a person.",
          evidence: "Pattern summary written and shared with the team.",
        },
        {
          title: "Meet physicians and service-line partners",
          support: "linked",
          owner: "HealthCo medical staff",
          cx: "Prompted and recorded, so the manager can see which relationships still have not happened.",
          evidence: "Introductions logged by the manager.",
        },
        {
          title: "Wellbeing baseline for the manager themselves",
          support: "delivered",
          owner: "New manager",
          cx: "A private check-in that makes load visible early, in a role where asking for help is culturally expensive.",
          evidence: "Baseline check-in completed.",
        },
      ],
      d60: [
        {
          title: "Publish a 90-day unit focus: three priorities, not ten",
          support: "delivered",
          owner: "New manager",
          cx: "Turns intent into committed goals with an owner and a date, and keeps the abandoned ones visible rather than quietly dropped.",
          evidence: "Three priorities committed and visible to the team.",
        },
        {
          title: "Start one visible quality or safety improvement",
          support: "tracked",
          owner: "New manager",
          depends: "Quality, incident and audit data",
          cx: "Holds the improvement as a tracked commitment with its measure, while the data stays in the quality system.",
          evidence: "Improvement scoped with a measure and a baseline.",
        },
        {
          title: "First structured feedback round with every report",
          support: "delivered",
          owner: "New manager",
          cx: "Prepares the conversation, including the one they are avoiding, and keeps what was agreed so it is not re-litigated.",
          evidence: "Feedback held with each direct report.",
        },
        {
          title: "Escalate a resourcing constraint with evidence",
          support: "delivered",
          owner: "New manager",
          cx: "A recorded decision with the evidence behind it, so an ask to the director is a case rather than a complaint.",
          evidence: "Decision recorded with evidence attached.",
        },
        {
          title: "Complete clinical competency sign-offs",
          support: "linked",
          owner: "HealthCo Clinical Education",
          depends: "Competency assessment records",
          cx: "Reminds and links. The clinical judgement about competence is not something this platform makes.",
          evidence: "Sign-off recorded by Clinical Education.",
        },
      ],
      d90: [
        {
          title: "90-day review with the director",
          support: "tracked",
          owner: "Director",
          cx: "Assembles the quarter's evidence — what was committed, what moved, what was blocked — so the review is a conversation about record, not recollection.",
          evidence: "Review recorded with its evidence pack.",
        },
        {
          title: "Read team health without surveilling anyone",
          support: "delivered",
          owner: "New manager",
          cx: "Participation-only aggregates: who is engaging, where load is concentrated. No individual wellbeing score is ever shown to a manager.",
          evidence: "Team health reviewed at aggregate level.",
        },
        {
          title: "Rebalance own time: leading versus covering shifts",
          support: "delivered",
          owner: "New manager",
          cx: "Delegation planning that names what only the manager can do, and what they are holding because it is comfortable.",
          evidence: "Delegation plan agreed with the team.",
        },
        {
          title: "Confirm the year's development plan",
          support: "delivered",
          owner: "New manager",
          cx: "Turns the assessment gap and the quarter's reality into a plan with activities, dates and a way to tell whether it worked.",
          evidence: "Development plan confirmed and scheduled.",
        },
        {
          title: "Address one underperformance situation properly",
          support: "delivered",
          owner: "New manager",
          cx: "Practice for the conversation, plus a route to request coaching support when the case is beyond a first-year manager.",
          evidence: "Conversation held; outcome recorded.",
        },
      ],
      d180: [
        {
          title: "Mid-year leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "Re-measures against the baseline, so movement is shown in the same terms it was first described.",
          evidence: "Reassessment completed; movement compared to baseline.",
        },
        {
          title: "Name the emerging charge nurses and successors",
          support: "tracked",
          owner: "New manager with Director",
          cx: "Records who is growing into what, linked to real development activity rather than a private opinion.",
          evidence: "Successors named with development evidence.",
        },
        {
          title: "Review the unit metric trend with the team",
          support: "tracked",
          owner: "New manager",
          depends: "Quality, patient experience and retention data",
          cx: "Frames the trend and the conversation, while the numbers stay in the systems that own them.",
          evidence: "Trend reviewed with the team; notes recorded.",
        },
        {
          title: "Hold one retention conversation early",
          support: "delivered",
          owner: "New manager",
          cx: "Surfaces who is at risk from patterns in engagement and load, and prepares the conversation before the resignation.",
          evidence: "Conversation held; commitment recorded.",
        },
        {
          title: "Span-of-control reality check with the director",
          support: "delivered",
          owner: "New manager with Director",
          cx: "Makes workload a structured, evidenced conversation using AONL's framing, instead of a complaint at the end of a bad month.",
          evidence: "Span reviewed; agreed adjustments recorded.",
        },
        {
          title: "Ask for the coaching they actually need",
          support: "delivered",
          owner: "New manager",
          cx: "A specific request — what the gap is and what support would close it — routed to the right person with the evidence attached.",
          evidence: "Coaching request submitted and triaged.",
        },
      ],
      d365: [
        {
          title: "Full-year impact review",
          support: "tracked",
          owner: "Director",
          depends: "Quality, retention, experience and budget data",
          cx: "Brings the year's commitments, evidence and outcomes into one record the director can read in ten minutes.",
          evidence: "Annual review recorded with evidence pack.",
        },
        {
          title: "Show what the team grew into",
          support: "delivered",
          owner: "New manager",
          cx: "The team's own growth record — learning completed, assessments, promotions — as the manager's real output.",
          evidence: "Team growth summary produced.",
        },
        {
          title: "Decide the next step: deepen or broaden",
          support: "delivered",
          owner: "New manager",
          cx: "A career conversation grounded in what the year showed, rather than what the manager hopes is true.",
          evidence: "Next-step decision recorded.",
        },
        {
          title: "Hand the year's lessons to the next new manager",
          support: "delivered",
          owner: "New manager",
          cx: "Captures what they would tell their own replacement, so the organisation stops relearning the same first year.",
          evidence: "Handover note published to the manager community.",
        },
        {
          title: "Re-contract expectations with the director",
          support: "delivered",
          owner: "New manager with Director",
          cx: "Sets the second year against the first year's evidence, with what will be different and what will be protected.",
          evidence: "Second-year expectations agreed.",
        },
      ],
    },
    demoNotes: [
      "Open on the first week. Every buyer recognises the manager who never gets out of staffing — the map names it before they do.",
      "Point at the clinical competency line. It says employer-owned, in plain words. That single label is what makes the rest of the page believable.",
      "Close on day 180: the same person, measured against their own baseline, asking for specific coaching with evidence attached.",
    ],
  },

  {
    id: "healthco-department-manager",
    tenant: "HealthCo",
    tenantNote: "Hospital · non-clinical",
    role: "Department Manager",
    icon: "building",
    who: "Leads a non-clinical department that serves the clinical areas — patient access, facilities, food services, revenue cycle. The role is deliberately generic: the shape repeats across every hospital department that is not clinical.",
    about:
      "This manager inherits commitments made before they arrived: service levels agreed with clinical areas, a budget set last year, and a team that has already watched two managers come and go. The year is about earning the right to change the commitments, not changing them in week two.",
    anchors: [
      {
        stat: "Serves the ward",
        note: "Non-clinical hospital departments are measured by the clinical areas they support, so the manager's first relationship is with people who are not their reports.",
      },
      {
        stat: "Inherited commitments",
        note: "Service levels, cost centres and shift patterns are in place on day one. The first quarter is spent understanding them, not rewriting them.",
      },
      {
        stat: "Generic on purpose",
        note: "No clinical or regulatory dependency is assumed. This is the map for every hospital department whose work is operational.",
      },
    ],
    phases: {
      week1: [
        {
          title: "Systems access, org orientation and policy sign-off",
          support: "linked",
          owner: "HealthCo HR & IT",
          depends: "HR onboarding, IT provisioning, policy attestations",
          cx: "A single checklist and one place to record what is still outstanding, so the manager is not chasing access in three systems.",
          evidence: "Access and attestations confirmed.",
        },
        {
          title: "Map the stakeholders across the departments you serve",
          support: "tracked",
          owner: "New manager",
          cx: "Builds the map and prompts the introductions — the clinical leads, the finance partner, the peers whose shifts depend on yours.",
          evidence: "Stakeholder map created; introductions logged.",
        },
        {
          title: "Listen-only one-to-ones with every direct report",
          support: "delivered",
          owner: "New manager",
          cx: "Prep, notes and continuity across conversations, so the team is heard before it is reorganised.",
          evidence: "First one-to-one held with each direct report.",
        },
        {
          title: "Baseline leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "Establishes the starting point the year will be measured against.",
          evidence: "Baseline completed.",
        },
        {
          title: "Set the first-week stance: understand the service first",
          support: "delivered",
          owner: "New manager",
          cx: "Names the intent and starts the daily check-in that keeps the first month deliberate.",
          evidence: "Intent set; check-ins running.",
        },
        {
          title: "Mandatory compliance and safety training",
          support: "linked",
          owner: "HealthCo Compliance",
          depends: "LMS and attestation records",
          cx: "Reminds and links. The completion record stays in the system of record.",
          evidence: "Training recorded in the LMS.",
        },
      ],
      d30: [
        {
          title: "Document the department's service commitments",
          support: "tracked",
          owner: "New manager",
          depends: "Internal service agreements, ticketing and turnaround data",
          cx: "Puts the inherited commitments in one place, in the manager's own words, so they can be discussed rather than discovered.",
          evidence: "Service commitments documented with their source.",
        },
        {
          title: "One-to-one cadence running with every direct report",
          support: "delivered",
          owner: "New manager",
          cx: "Holds the cadence and carries what was agreed forward.",
          evidence: "Cadence held for four consecutive weeks.",
        },
        {
          title: "Separate the quick wins from the traps",
          support: "delivered",
          owner: "New manager",
          cx: "A recorded judgement about what can be fixed fast and what will cost more than it saves — with the reasoning kept.",
          evidence: "Two decisions recorded with their reasoning.",
        },
        {
          title: "Learn the budget and the cost centres",
          support: "linked",
          owner: "HealthCo Finance",
          depends: "Budget reports and cost-centre structure",
          cx: "Prompts the conversation and holds what the manager learned, while the numbers stay with Finance.",
          evidence: "Budget walkthrough completed with Finance.",
        },
        {
          title: "Wellbeing baseline for the manager",
          support: "delivered",
          owner: "New manager",
          cx: "A private check-in that makes load visible in a role that is usually described only in terms of service.",
          evidence: "Baseline check-in completed.",
        },
      ],
      d60: [
        {
          title: "Publish a 90-day plan with three priorities",
          support: "delivered",
          owner: "New manager",
          cx: "Committed goals with owners and dates, visible to the team and the director.",
          evidence: "Three priorities committed.",
        },
        {
          title: "Scope one process improvement with a measured baseline",
          support: "tracked",
          owner: "New manager",
          depends: "Operational data held by the department",
          cx: "Holds the improvement as a tracked commitment with a measure, so the claim at month six is testable.",
          evidence: "Improvement scoped with baseline and measure.",
        },
        {
          title: "First structured feedback round",
          support: "delivered",
          owner: "New manager",
          cx: "Prepares each conversation and keeps what was agreed, including the difficult one.",
          evidence: "Feedback held with each direct report.",
        },
        {
          title: "Build the cross-department relationships the role depends on",
          support: "tracked",
          owner: "New manager",
          cx: "Tracks which relationships exist and which are still missing, before a service failure makes the point.",
          evidence: "Key relationships confirmed.",
        },
        {
          title: "Check audit and compliance readiness",
          support: "linked",
          owner: "HealthCo Compliance",
          depends: "Audit schedule and findings",
          cx: "Reminds and links. Readiness is confirmed by the compliance function, not by this platform.",
          evidence: "Readiness confirmed by Compliance.",
        },
      ],
      d90: [
        {
          title: "90-day review with the director",
          support: "tracked",
          owner: "Director",
          cx: "Assembles the quarter's commitments and evidence into one review record.",
          evidence: "Review recorded with evidence pack.",
        },
        {
          title: "Read team health honestly",
          support: "delivered",
          owner: "New manager",
          cx: "Participation-only aggregates that show engagement and load without turning a wellbeing check-in into a performance metric.",
          evidence: "Team health reviewed at aggregate level.",
        },
        {
          title: "Rebalance own time toward managing",
          support: "delivered",
          owner: "New manager",
          cx: "Delegation planning that names what the manager is still doing because it is familiar.",
          evidence: "Delegation plan agreed.",
        },
        {
          title: "Confirm the year's development plan",
          support: "delivered",
          owner: "New manager",
          cx: "A plan with activities, dates and a way to tell whether it worked.",
          evidence: "Development plan confirmed.",
        },
        {
          title: "Handle one difficult people situation",
          support: "delivered",
          owner: "New manager",
          cx: "Conversation practice plus a route to request coaching support when the case needs more than a first-year manager has.",
          evidence: "Situation addressed; outcome recorded.",
        },
      ],
      d180: [
        {
          title: "Mid-year leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "Re-measures against the baseline in the same terms.",
          evidence: "Reassessment completed.",
        },
        {
          title: "Name the department's emerging talent",
          support: "tracked",
          owner: "New manager",
          cx: "Links people to real development activity rather than a private impression.",
          evidence: "Emerging talent named with evidence.",
        },
        {
          title: "Review the service-level trend with stakeholders",
          support: "tracked",
          owner: "New manager",
          depends: "Service and turnaround reporting",
          cx: "Frames the conversation with the clinical areas served; the numbers stay in their system.",
          evidence: "Trend reviewed with stakeholders.",
        },
        {
          title: "Hold one retention conversation early",
          support: "delivered",
          owner: "New manager",
          cx: "Surfaces risk from engagement and load patterns, and prepares the conversation before the resignation.",
          evidence: "Conversation held; commitment recorded.",
        },
        {
          title: "Ask for the coaching that fits the gap",
          support: "delivered",
          owner: "New manager",
          cx: "A specific, evidenced request routed to the right support.",
          evidence: "Coaching request submitted.",
        },
      ],
      d365: [
        {
          title: "Annual impact review",
          support: "tracked",
          owner: "Director",
          depends: "Service, cost and retention data",
          cx: "One record of what was committed, what moved and what was blocked.",
          evidence: "Annual review recorded.",
        },
        {
          title: "Show the team's growth",
          support: "delivered",
          owner: "New manager",
          cx: "The team's learning and progression as the manager's real output.",
          evidence: "Team growth summary produced.",
        },
        {
          title: "Choose the next step",
          support: "delivered",
          owner: "New manager",
          cx: "A career conversation grounded in the year's evidence.",
          evidence: "Next-step decision recorded.",
        },
        {
          title: "Leave the role easier to inherit",
          support: "delivered",
          owner: "New manager",
          cx: "Captures what the next manager needs, so the department stops restarting every two years.",
          evidence: "Handover note published.",
        },
        {
          title: "Re-contract expectations with the director",
          support: "delivered",
          owner: "New manager with Director",
          cx: "Sets year two against year one's record.",
          evidence: "Second-year expectations agreed.",
        },
      ],
    },
    demoNotes: [
      "Use this map when the buyer is not clinical. Same structure as the nurse manager, no clinical dependencies — it shows the method travels.",
      "The inherited-commitments framing lands with operations directors: it names the thing they already know is true about internal moves.",
      "Point at the audit readiness line as employer-owned. It is the fastest way to prove the map is not overselling.",
    ],
  },

  {
    id: "summit-freight-operations-manager",
    tenant: "Summit Freight",
    tenantNote: "BPO · operations",
    role: "Operations Manager",
    icon: "truck",
    who: "Promoted from team leader. Owns several teams and customer accounts — service levels, ramp time, attrition and the client relationship — with team leaders between them and the floor.",
    about:
      "The first year is a shift from running a queue to running the people who run queues. The pressure is commercial and immediate: a client contract with penalties, a floor with high turnover, and team leaders who were promoted for the same reasons and given the same absence of preparation.",
    anchors: [
      {
        stat: "~70%",
        note: "COPC: contact centres typically see around 70% or more of first-year attrition inside the first 90 days.",
      },
      {
        stat: "3× and 2×",
        note: "COPC: staff who see their team leader as technically competent are three times more satisfied and twice as likely to stay another year.",
      },
      {
        stat: "$4K–$21K",
        note: "McKinsey: replacing an agent runs roughly $4K–$7K in recruiting plus ~$10K–$21K in training, before ramp-up.",
      },
    ],
    phases: {
      week1: [
        {
          title: "Account immersion: contracts, service levels and penalties",
          support: "linked",
          owner: "Summit Freight account management",
          depends: "MSA, statement of work, penalty schedules",
          cx: "Links the documents and records the manager's understanding, so the first client call is not the first time they read the contract.",
          evidence: "Contract walkthrough completed; questions logged.",
        },
        {
          title: "Meet the client counterpart",
          support: "linked",
          owner: "Client account team",
          cx: "Prompted and recorded, so a relationship that usually waits until the first escalation starts in week one.",
          evidence: "Introduction completed.",
        },
        {
          title: "Walk the floor and meet every team leader",
          support: "tracked",
          owner: "New manager",
          cx: "A roster of who leads what, and a record of who has actually been met — not just scheduled.",
          evidence: "All team leaders met; notes recorded.",
        },
        {
          title: "Listen-only one-to-ones with each team leader",
          support: "delivered",
          owner: "New manager",
          cx: "Prep, notes and continuity, so the second conversation builds on the first rather than repeating it.",
          evidence: "First one-to-one held with each team leader.",
        },
        {
          title: "Baseline leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "A starting point for a role that is usually entered with no leadership preparation at all.",
          evidence: "Baseline completed.",
        },
        {
          title: "Access to workforce, quality and CRM reporting",
          support: "linked",
          owner: "Summit Freight IT",
          depends: "WFM, QA and CRM platforms",
          cx: "One checklist of what is still blocked, so performance conversations are not delayed by missing dashboards.",
          evidence: "Access confirmed.",
        },
      ],
      d30: [
        {
          title: "Own the daily performance rhythm",
          support: "tracked",
          owner: "New manager",
          depends: "WFM intraday and service-level reporting",
          cx: "Holds the commitments the rhythm creates — the intraday call, the handover, the escalation — while the reporting stays in WFM.",
          evidence: "Rhythm running for two consecutive weeks.",
        },
        {
          title: "One-to-one cadence with every team leader",
          support: "delivered",
          owner: "New manager",
          cx: "Keeps the cadence and carries each agreement into the next conversation.",
          evidence: "Cadence held for four consecutive weeks.",
        },
        {
          title: "Establish the attrition and ramp baseline",
          support: "tracked",
          owner: "New manager with HR",
          depends: "HRIS, WFM and recruitment data",
          cx: "Records the starting attrition and ramp figures with their source, so the year's claim is measured against a number that existed on day one.",
          evidence: "Baseline recorded with source and date.",
        },
        {
          title: "Sit in on one quality calibration",
          support: "linked",
          owner: "Summit Freight quality team",
          cx: "Prompts and records attendance. The scoring judgement belongs to Quality.",
          evidence: "Calibration attended.",
        },
        {
          title: "Wellbeing baseline for the manager and the floor",
          support: "delivered",
          owner: "New manager",
          cx: "Private check-ins that make load visible early, at a level where a bad month is otherwise only visible as attrition later.",
          evidence: "Baseline check-ins completed.",
        },
        {
          title: "Name the two accounts most at risk",
          support: "delivered",
          owner: "New manager",
          cx: "Turns scattered signals into a short, evidenced list of where attention goes first — without scoring any individual.",
          evidence: "Risk list recorded with reasoning.",
        },
      ],
      d60: [
        {
          title: "Publish 90-day operating priorities",
          support: "delivered",
          owner: "New manager",
          cx: "Three committed priorities with owners and dates, replacing the ten things everyone is worried about.",
          evidence: "Priorities committed and visible.",
        },
        {
          title: "Build the team leaders' coaching cadence",
          support: "delivered",
          owner: "New manager",
          cx: "The manager's real leverage: structured one-to-ones between team leaders and agents, prepared and carried forward rather than left to goodwill.",
          evidence: "Coaching cadence running across teams.",
        },
        {
          title: "Handle one client escalation with evidence",
          support: "delivered",
          owner: "New manager",
          cx: "A recorded decision with the evidence behind it, so the response to the client is a case rather than an apology.",
          evidence: "Escalation resolved; decision recorded.",
        },
        {
          title: "Start frontline listening that is not surveillance",
          support: "delivered",
          owner: "New manager",
          cx: "Short floor check-ins delivered where people already work, reported only as aggregates. Nobody is individually scored, and the manager cannot see who said what.",
          evidence: "Frontline listening running; aggregate view available.",
        },
        {
          title: "Scope a shift or staffing change",
          support: "tracked",
          owner: "New manager with WFM",
          depends: "Workforce planning",
          cx: "Holds the change as a tracked commitment with its rationale, so a later result can be traced to it.",
          evidence: "Change scoped and recorded.",
        },
        {
          title: "Run one ramp-time experiment",
          support: "tracked",
          owner: "New manager with Training",
          depends: "Training and nesting data",
          cx: "One testable change with a measure, instead of a general push to improve onboarding.",
          evidence: "Experiment scoped with measure and end date.",
        },
      ],
      d90: [
        {
          title: "90-day review with the operations director, feeding the client review",
          support: "tracked",
          owner: "Operations Director",
          cx: "Assembles the quarter's evidence into a review record the same material can be drawn from for the client conversation.",
          evidence: "Review recorded with evidence pack.",
        },
        {
          title: "Read team leader capability honestly",
          support: "delivered",
          owner: "New manager",
          cx: "Capability across the team leaders, measured the same way, so the development plan is targeted rather than uniform.",
          evidence: "Capability read completed.",
        },
        {
          title: "Early-warning review of attrition",
          support: "delivered",
          owner: "New manager with HR",
          cx: "Aggregate engagement and load patterns against the day-one baseline, at a level of detail that cannot identify a person.",
          evidence: "Early-warning review held.",
        },
        {
          title: "Move from firefighting to coaching",
          support: "delivered",
          owner: "New manager",
          cx: "Delegation planning that names what the manager is holding onto, and what the team leaders should own by month six.",
          evidence: "Delegation plan agreed.",
        },
        {
          title: "Confirm the year's development plan",
          support: "delivered",
          owner: "New manager",
          cx: "A plan with activities, dates and evidence, tied to the capability read.",
          evidence: "Development plan confirmed.",
        },
      ],
      d180: [
        {
          title: "Mid-year leadership assessment",
          support: "delivered",
          owner: "New manager",
          cx: "Re-measured against the baseline in the same terms.",
          evidence: "Reassessment completed.",
        },
        {
          title: "Build the team leader pipeline",
          support: "tracked",
          owner: "New manager",
          cx: "Records who is ready for the next step and what evidence supports it — the alternative to hiring outside every time.",
          evidence: "Pipeline named with evidence.",
        },
        {
          title: "Review customer satisfaction and service levels with the client",
          support: "tracked",
          owner: "New manager with account management",
          depends: "CSAT and service-level reporting",
          cx: "Frames the conversation and holds the commitments made in it.",
          evidence: "Client review held; commitments recorded.",
        },
        {
          title: "Turn around or exit one underperforming team leader",
          support: "delivered",
          owner: "New manager",
          cx: "Conversation practice, a documented plan and a route to coaching support — the situation most new operations managers avoid for a year.",
          evidence: "Plan agreed; outcome recorded.",
        },
        {
          title: "Hold retention conversations for the people most at risk",
          support: "delivered",
          owner: "New manager",
          cx: "Prepares the conversation from aggregate signals before the resignation lands on a Monday.",
          evidence: "Conversations held; commitments recorded.",
        },
        {
          title: "Check seat economics against the contract",
          support: "tracked",
          owner: "New manager with Finance",
          depends: "Account profitability and contract terms",
          cx: "Holds the comparison the manager is accountable for, with the assumptions visible rather than buried.",
          evidence: "Seat economics reviewed with Finance.",
        },
      ],
      d365: [
        {
          title: "Annual account review: service, attrition against the contract ceiling, ramp, satisfaction",
          support: "tracked",
          owner: "Operations Director",
          depends: "Contract terms, HRIS and service reporting",
          cx: "One record across every measure the contract names, so the renewal conversation is evidence rather than narrative.",
          evidence: "Annual review recorded with evidence pack.",
        },
        {
          title: "Show the leadership bench you built",
          support: "delivered",
          owner: "New manager",
          cx: "Team leaders developed, agents promoted, capability measured — the output that outlasts the manager's own tenure.",
          evidence: "Bench summary produced.",
        },
        {
          title: "Choose the next step",
          support: "delivered",
          owner: "New manager",
          cx: "A career conversation grounded in a year of evidence.",
          evidence: "Next-step decision recorded.",
        },
        {
          title: "Hand over a playbook, not a memory",
          support: "delivered",
          owner: "New manager",
          cx: "Captures the operating rhythm that worked, so the next manager inherits a method instead of a phone full of contacts.",
          evidence: "Playbook published.",
        },
        {
          title: "Re-contract with the client and the director",
          support: "delivered",
          owner: "New manager",
          cx: "Sets year two against year one's record, with what will be protected and what will change.",
          evidence: "Second-year expectations agreed.",
        },
      ],
    },
    demoNotes: [
      "Lead with the 70% figure. A BPO buyer has lived that number and will lean in immediately.",
      "Show the frontline listening line and its aggregate-only rule. It answers the surveillance objection before they raise it.",
      "Close on the bench at day 365: the manager's real output is team leaders who can replace them.",
    ],
  },
];

export const SOURCES = [
  {
    label: "AONL — Nurse Manager Competencies (2023)",
    note: "The three domains and the 24-hour accountability definition behind the nurse manager map.",
    url: "https://www.aonl.org/nurse-manager-competencies",
  },
  {
    label: "AONL — Span of Accountability (2024)",
    note: "Ties nurse manager workload to satisfaction and turnover; the basis for the day-180 span conversation.",
    url: "https://www.aonl.org/news/AONL-Releases-Span-of-Accountability-Tool",
  },
  {
    label: "COPC — Onboarding and attrition in the first 90 days",
    note: "The ~70% first-90-day attrition figure and the team leader competence correlation.",
    url: "https://www.copc.com/onboarding-best-practices-reducing-attrition-in-the-first-90-days/",
  },
  {
    label: "McKinsey — Customer care: the future talent factory",
    note: "Replacement cost ranges for contact centre agents and the case for promoting from within.",
    url: "https://www.mckinsey.com/~/media/McKinsey/Business%20Functions/Operations/Our%20Insights/Customer%20care%20The%20future%20talent%20factory/Customer-care-The-future-talent-factory.pdf",
  },
  {
    label: "Successful Transition From Staff Nurse to Nurse Manager",
    note: "The staff-nurse-to-manager transition as a distinct role change rather than a promotion.",
    url: "https://www.researchgate.net/publication/276304277_Successful_Transition_From_Staff_Nurse_to_Nurse_Manager",
  },
];

export function supportOf(key) {
  return SUPPORT[key] ?? SUPPORT.tracked;
}

export function phaseTotals(profile, phaseKey) {
  const list = profile?.phases?.[phaseKey] ?? [];
  return {
    total: list.length,
    delivered: list.filter((m) => m.support === "delivered").length,
    tracked: list.filter((m) => m.support === "tracked").length,
    linked: list.filter((m) => m.support === "linked").length,
  };
}
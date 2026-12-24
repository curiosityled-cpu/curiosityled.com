/**
 * The walkthrough map.
 *
 * A demonstration is only convincing if every surface a buyer is shown has
 * something in it. This is the checklist behind that promise: each feature
 * area of the platform, the records that make it look real, and the entity
 * each count comes from. The console reads live counts against these names,
 * so it can say plainly what is populated and what is still empty rather than
 * assuming the seed did its job.
 *
 * Entity names here must match the backend allowlist in `demoConsole`, which
 * is what actually counts them.
 */

export const FEATURE_GROUPS = [
  {
    key: "cadence",
    label: "Daily cadence",
    items: [
      { entity: "DailyCheckIn", label: "Daily check-ins", note: "Morning, midday and evening, with notes" },
      { entity: "WeeklyCheckIn", label: "Weekly reflections", note: "The Friday rhythm summary" },
      { entity: "CheckInLeaderNote", label: "Leader notes", note: "What a manager wrote after reading a check-in" },
      { entity: "CheckInCustomQuestion", label: "Custom questions", note: "Tenant-authored operational questions" },
      { entity: "ManagerPulse", label: "Manager pulses", note: "The manager's own daily signal" },
    ],
  },
  {
    key: "performance",
    label: "Performance and goals",
    items: [
      { entity: "Goal", label: "Goals and KPIs", note: "Cascaded, in flight and completed" },
      { entity: "KPI", label: "KPI definitions", note: "Owned measures with targets" },
      { entity: "OrgBusinessGoal", label: "Org business goals", note: "The company-level objectives goals cascade from" },
      { entity: "DecisionJournal", label: "Decision journal", note: "Decisions logged with their reasoning" },
      { entity: "DelegationPlan", label: "Delegation plans", note: "What a manager handed on, and to whom" },
    ],
  },
  {
    key: "talent",
    label: "Talent and succession",
    items: [
      { entity: "Assessment", label: "Assessments", note: "Leadership Index and custom signals" },
      { entity: "AssessmentSubmission", label: "Assessment responses", note: "Completed submissions with scores" },
      { entity: "LeadershipProfileReport", label: "Leadership profiles", note: "The generated profile report" },
      { entity: "CriticalRole", label: "Critical roles", note: "Succession-critical positions" },
      { entity: "SuccessorCandidacy", label: "Successor candidacies", note: "Readiness and evidence per candidate" },
      { entity: "TalentPoolMembership", label: "Talent pools", note: "Pool membership and notes" },
      { entity: "CareerPath", label: "Career paths", note: "Defined routes between roles" },
    ],
  },
  {
    key: "development",
    label: "Development and learning",
    items: [
      { entity: "Journey", label: "Journeys", note: "Structured development paths" },
      { entity: "JourneyEnrollment", label: "Journey enrolments", note: "People part-way through a journey" },
      { entity: "Course", label: "Courses", note: "Courses with lessons and media" },
      { entity: "CourseProgress", label: "Course progress", note: "Lesson-level completion" },
      { entity: "LearningResource", label: "Library resources", note: "Articles, videos, ebooks and links" },
      { entity: "AssignedLearning", label: "Assigned learning", note: "What has been given to whom, and when it is due" },
      { entity: "DevelopmentExperience", label: "Development experiences", note: "Coaching, workshops and stretch work" },
      { entity: "CoachingEngagement", label: "Coaching engagements", note: "Engagements with sessions behind them" },
    ],
  },
  {
    key: "operations",
    label: "Operational truth",
    items: [
      { entity: "CustomerAccount", label: "Customer accounts", note: "The accounts the tenant serves" },
      { entity: "EmployeeAssignment", label: "Staff assignments", note: "Who works on which account" },
      { entity: "ICRoster", label: "Frontline roster", note: "People who check in without a login" },
      { entity: "ManagerPortfolio", label: "Manager portfolios", note: "Which accounts a manager can see" },
      { entity: "InterventionRecord", label: "Interventions", note: "What was done, and what moved" },
      { entity: "WorkforceAssumption", label: "Seat economics", note: "The assumptions behind every dollar figure" },
      { entity: "RoleTaxonomy", label: "Role taxonomy", note: "Tiers, tracks and title mappings" },
    ],
  },
  {
    key: "reviews",
    label: "Reviews and recognition",
    items: [
      { entity: "ReviewParticipant", label: "Review participants", note: "People inside a live review cycle" },
      { entity: "MeetingRecord", label: "One-to-one records", note: "Scheduled and completed conversations" },
      { entity: "PointTransaction", label: "Points awarded", note: "Recognition activity" },
      { entity: "UserAchievement", label: "Achievements", note: "Badges and levels earned" },
      { entity: "Notification", label: "Notifications", note: "Nudges, reminders and proactive insights" },
    ],
  },
];

export const ALL_FEATURE_ITEMS = FEATURE_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.label, groupKey: group.key }))
);

/**
 * Card configurations for a walkthrough.
 *
 * The same product looks different to a frontline manager and to a CHRO, and a
 * demonstration often needs to show one story at a time. A preset decides which
 * Lead sections are on screen; `full` is the untouched product.
 */
export const DEMO_PRESETS = [
  {
    key: "full",
    label: "Full platform",
    description: "Every card on every surface. The default, and what a buyer sees when nothing is curated.",
    hiddenSections: [],
  },
  {
    key: "manager_essentials",
    label: "Manager essentials",
    description: "Rhythm and playbook only, for a frontline manager walkthrough without the talent read.",
    hiddenSections: ["scorecard", "reflect"],
  },
  {
    key: "talent_lens",
    label: "Talent lens",
    description: "Scorecard and reflection only, for a talent or succession conversation.",
    hiddenSections: ["rhythm"],
  },
  {
    key: "team_first",
    label: "Team first",
    description: "Opens on the team's day, with the personal cards behind the toggle.",
    hiddenSections: ["scorecard"],
    defaultScope: "team",
  },
];

export const LEAD_SECTIONS = [
  { key: "rhythm", label: "Rhythm (check-ins and playbook)" },
  { key: "scorecard", label: "Talent scorecard" },
  { key: "reflect", label: "Reflect" },
];

export function presetByKey(key) {
  return DEMO_PRESETS.find((preset) => preset.key === key) || DEMO_PRESETS[0];
}
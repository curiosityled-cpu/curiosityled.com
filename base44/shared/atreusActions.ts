/**
 * The executable action inventory.
 *
 * One table answers three questions that used to be scattered: what Atreus can
 * do, how dangerous it is, and who is allowed to do it. The Teams router, the
 * console and the audit all read this table, so an action cannot be reachable in
 * one place and invisible in another.
 *
 * Two rules hold the model together:
 *
 *   1. Nothing executes unless it is BOTH listed here and enabled for the
 *      tenant. A key that is missing from the tenant's enabled list is refused
 *      before any handler runs, whatever the person's role.
 *   2. Enabling an action never widens a permission. The role and scope checks
 *      below are the same boundaries the person already has in the app.
 */

export type Operation = "read" | "write" | "admin";
export type Scope = "self" | "team" | "org";
export type Confirmation = "none" | "inline" | "confirm" | "typed";

export interface ActionDef {
  key: string;
  label: string;
  category: string;
  operation: Operation;
  scope: Scope;
  confirmation: Confirmation;
  /** Rollout stage: 1 identity + reads, 2 personal writes, 3 team, 4 org/sync. */
  phase: 1 | 2 | 3 | 4;
  /** Live in Teams by default when a tenant reaches the stage. */
  defaultEnabled: boolean;
  idempotent: boolean;
  /** Roles that may use it. Empty means any authenticated person in the tenant. */
  roles?: string[];
  /** Which built-in handler runs it. Absent means the conversational engine owns it. */
  handler?: "goals" | "notifications" | "learning" | "team_rollup" | "check_in";
}

export const ORG_ADMIN_ROLES = [
  "Admin Level 1",
  "Admin Level 2",
  "Super Administrator",
  "Platform Admin",
];

export const PLATFORM_ADMIN_ROLES = ["Platform Admin", "Super Administrator"];

/** Actions Atreus answers directly inside Teams, on the person's own identity. */
const CONVERSATIONAL_ACTIONS: ActionDef[] = [
  {
    key: "view_my_goals",
    label: "Show my goals",
    category: "Goals",
    operation: "read",
    scope: "self",
    confirmation: "none",
    phase: 1,
    defaultEnabled: true,
    idempotent: true,
    handler: "goals",
  },
  {
    key: "view_my_notifications",
    label: "Show my notifications",
    category: "Notifications",
    operation: "read",
    scope: "self",
    confirmation: "none",
    phase: 1,
    defaultEnabled: true,
    idempotent: true,
    handler: "notifications",
  },
  {
    key: "view_my_learning",
    label: "Show my learning",
    category: "Learning",
    operation: "read",
    scope: "self",
    confirmation: "none",
    phase: 1,
    defaultEnabled: true,
    idempotent: true,
    handler: "learning",
  },
  {
    key: "submit_check_in",
    label: "Complete a daily check-in",
    category: "Check-ins",
    operation: "write",
    scope: "self",
    confirmation: "inline",
    phase: 2,
    defaultEnabled: true,
    idempotent: false,
    handler: "check_in",
  },
  {
    key: "view_team_rollup",
    label: "Show my team's check-in summary",
    category: "Team",
    operation: "read",
    scope: "team",
    confirmation: "none",
    phase: 3,
    defaultEnabled: false,
    idempotent: true,
    handler: "team_rollup",
  },
];

// ── Agent tool inventory ─────────────────────────────────────────────────────
// The names Atreus already offers in the web app. They are classified once here
// rather than re-guessed per surface.

const AGENT_READS = [
  "generateReport", "getUserAchievements", "explainBadgeCriteria", "trackLearningProgress",
  "suggestLearningForGaps", "generateUserActivityReport", "identifyInactiveUsers",
  "createFormFromDescription", "suggestQuestionTypes", "designConditionalLogic",
  "recommendFormTemplate", "analyzeFormSubmissions", "exportFormData", "autoTriageRequest",
  "prioritizeRequests", "createInterventionPlan", "suggestBoardLayout", "analyzeGoalDependencies",
  "suggestGoalMilestones", "alignGoalsToCareerPath", "identifyGoalsAtRisk", "structureJourneyPath",
  "suggestContentGating", "selectLearningResources", "analyzeJourneyEffectiveness",
  "interpretDashboardMetrics", "identifyOutliers", "compareDepartments", "detectTrends",
  "generateBenchmarkReport", "explainMetricChange", "forecastMetric",
  "identifyInterventionOpportunities", "createCompetency", "mapCompetencyToAssessment",
  "defineCompetencyLevels", "suggestCompetencyDevelopment", "recommendCareerPathFromCerts",
  "setCertificationReminder", "suggestPointAwards", "designBadgeStructure",
  "suggestSubjectLines", "validateTemplateVariables", "previewEmailWithData",
  "viewUserEngagementMetrics", "suggestAutomationWorkflows",
];

const AGENT_TEAM_WRITES = [
  "createReminder", "scheduleNotification", "assignLearning", "createGoal",
  "scheduleCalendarEvent", "inviteUser", "sendEmail", "resendUserInvitation",
  "unlockUserAccount", "assignAssessment", "assignOnboardingPlan", "assignCohort",
  "assignJourneyToTeam", "assignRequestToUser", "bulkUpdateRequestStatus",
  "bulkUpdateGoalProgress", "addJourneyMilestones", "cloneJourneyAsTemplate",
  "enrollUserInExperience", "linkCompetenciesToRole", "verifyCertification",
  "processExternalAssessment", "awardPointsToUser", "bulkAssignAssessments",
  "bulkAssignLearning", "bulkCreateGoals", "createCompetition",
];

const AGENT_ORG_WRITES = [
  "cascadeGoal", "suspendUserAccount", "assignLicense", "setAccountExpiration",
];

const AGENT_CRITICAL = ["bulkInviteUsers", "terminateUserSessions", "bulkSetAccountExpiration"];

function humanise(name: string) {
  return name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

function categoryFor(name: string) {
  if (/goal/i.test(name)) return "Goals";
  if (/learn|journey|course|competenc/i.test(name)) return "Learning";
  if (/assess|competenc/i.test(name)) return "Assessment";
  if (/user|invite|account|license|terminate|suspend/i.test(name)) return "User management";
  if (/report|analytic|dashboard|metric|trend|benchmark|forecast|insight/i.test(name)) return "Insights";
  if (/form/i.test(name)) return "Signals";
  if (/request/i.test(name)) return "Requests";
  if (/email/i.test(name)) return "Notifications";
  if (/badge|point|competition|gamif/i.test(name)) return "Recognition";
  if (/calendar|reminder|schedule/i.test(name)) return "Scheduling";
  return "Atreus";
}

function agentActions(): ActionDef[] {
  const make = (
    name: string,
    operation: Operation,
    scope: Scope,
    confirmation: Confirmation,
    phase: 1 | 2 | 3 | 4,
    idempotent: boolean
  ): ActionDef => ({
    key: `agent:${name}`,
    label: humanise(name),
    category: categoryFor(name),
    operation,
    scope,
    confirmation,
    phase,
    defaultEnabled: false,
    idempotent,
  });

  return [
    ...AGENT_READS.map((n) => make(n, "read", n.includes("User") ? "org" : "team", "none", 3, true)),
    ...AGENT_TEAM_WRITES.map((n) => make(n, "write", "team", "confirm", 3, false)),
    ...AGENT_ORG_WRITES.map((n) => make(n, "write", "org", "confirm", 4, false)),
    ...AGENT_CRITICAL.map((n) => make(n, "admin", "org", "typed", 4, false)),
  ];
}

export const ACTION_REGISTRY: ActionDef[] = [...CONVERSATIONAL_ACTIONS, ...agentActions()];

const BY_KEY = new Map(ACTION_REGISTRY.map((a) => [a.key, a]));

export function getAction(key: string): ActionDef | null {
  return BY_KEY.get(key) || null;
}

/**
 * The registry as this tenant sees it: every action, marked with whether the
 * tenant has switched it on. The console renders exactly this, so what an
 * administrator sees is what the router enforces.
 */
export function catalogueForTenant(enabledKeys: string[] = []) {
  const enabled = new Set(enabledKeys);
  return ACTION_REGISTRY.map((action) => ({
    ...action,
    enabled: enabled.has(action.key),
    // Only an action with a Teams handler can actually run in Teams today. The
    // rest are listed so the inventory is complete, and are marked unavailable
    // rather than switched on to fail at the first request.
    available: !!action.handler,
  }));
}

/** Keys a tenant gets when it first reaches a stage. */
export function defaultsForStage(stage: number) {
  return ACTION_REGISTRY.filter((a) => a.defaultEnabled && a.phase <= stage).map((a) => a.key);
}

export interface AuthorizeInput {
  appRole?: string | null;
  isManagerOfTarget?: boolean;
  targetEmail?: string | null;
  callerEmail?: string | null;
}

export interface AuthorizeResult {
  allowed: boolean;
  reason?: string;
  message?: string;
}

/**
 * Whether this person may use this action, at this scope, on this record.
 *
 * Scope is checked against the actual target, not against what the caller says
 * the target is: a self-scoped action with a different target is refused, and a
 * team-scoped action needs a real reporting relationship.
 */
export function authorizeAction(
  action: ActionDef,
  input: AuthorizeInput
): AuthorizeResult {
  const role = input.appRole || "";
  const target = (input.targetEmail || "").toLowerCase();
  const caller = (input.callerEmail || "").toLowerCase();

  if (action.roles?.length && !action.roles.includes(role)) {
    return {
      allowed: false,
      reason: "ROLE_INSUFFICIENT",
      message: "Your role in Curiosity Led does not include this action.",
    };
  }

  if (action.scope === "self") {
    if (target && caller && target !== caller) {
      return {
        allowed: false,
        reason: "SCOPE_DENIED",
        message: "That action only applies to your own record.",
      };
    }
    return { allowed: true };
  }

  if (action.scope === "team") {
    if (ORG_ADMIN_ROLES.includes(role)) return { allowed: true };
    if (input.isManagerOfTarget) return { allowed: true };
    return {
      allowed: false,
      reason: "SCOPE_DENIED",
      message: "This action applies to people you manage. That relationship was not found.",
    };
  }

  // org
  if (ORG_ADMIN_ROLES.includes(role)) return { allowed: true };
  return {
    allowed: false,
    reason: "ROLE_INSUFFICIENT",
    message: "This action is limited to organisation administrators.",
  };
}

/** One line describing an action, used in audit summaries. */
export function describeAction(action: ActionDef) {
  return `${action.label} (${action.operation}, ${action.scope})`;
}
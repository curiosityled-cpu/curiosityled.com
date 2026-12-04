/**
 * The app documentation Help mode answers from, alongside the curated
 * HelpArticle library.
 *
 * This is the second source: a plain, maintained description of what each area
 * of the product actually is, who it is for, and the handful of things that
 * genuinely trip people up. Keeping it here — rather than letting the model
 * describe the product from imagination — is what lets an answer say "this
 * screen is for X" with something behind it.
 *
 * When a screen is renamed or a flow changes, update the entry here. The
 * assistant quotes these, so a stale entry becomes a wrong answer.
 */

export const APP_ROLES: Record<string, string> = {
  'User Level 1': 'an individual contributor — sees their own check-ins, goals and learning',
  'User Level 2': 'a team leader — additionally sees the people who report to them',
  'Analyst': 'an analyst — organisation-wide reporting, read-only on people data',
  'Executive': 'an executive — organisation-wide intelligence and reports',
  'HRBP': 'an HR business partner — works across the portfolios assigned to them',
  'Admin Level 1': 'a program administrator — runs programs, journeys and signals',
  'Admin Level 2': 'an HR administrator — manages people, performance cycles and configuration',
  'Super Administrator': 'the administrator of one organisation — full control inside that tenant',
  'Partner Business Administrator': 'a partner administrator — works across several client organisations',
  'Platform Admin': 'the platform operator — every organisation, plus support and platform settings',
  'Leadership Coach': 'a leadership coach — works with their own coachees',
  'Consultant': 'a consultant — works with the engagements assigned to them',
};

export const APP_AREAS = [
  {
    name: 'Lead (Today)',
    path: '/today',
    for: 'anyone with people responsibilities',
    what: 'The daily home. Shows today\u2019s check-in state, the three priorities you set, your own goals, and what Atreus has noticed. It is the starting point of the daily rhythm: a morning intent, a midday priority check, an evening reflection.',
    gotchas: [
      'A check-in is per day per type (morning or evening). If the day already has one, the card shows the answers instead of the form.',
      'The three priorities are set in the evening for the next day. If the evening check-in was skipped, tomorrow starts without priorities.',
    ],
  },
  {
    name: 'Perform',
    path: '/team',
    for: 'managers, HR administrators and analysts',
    what: 'Everything about the people you are responsible for: who reports to you, their check-in history, their goals, and any review cycle they are part of. Scoped views (Team, Check-ins, Reviews) sit across the top.',
    gotchas: [
      'The People list follows the reporting relationship recorded on each person\u2019s profile, not team labels. Someone who moved team appears under their new manager, not their old one.',
      'A check-in can only be seen if it was submitted. There is no "should have" record for a day nobody filled in.',
      'Check-in history visibility for a leader is limited to the people who report to them. Seeing a wider group needs an administrator role.',
    ],
  },
  {
    name: 'Develop (My Development)',
    path: '/my-development',
    for: 'everyone',
    what: 'Your own learning: assigned courses and journeys, what is due, what you have completed, and your certificates.',
    gotchas: [
      'A course only reaches 100% once every lesson in the published version is marked complete. A course that was republished after you started may have new lessons.',
      'A certificate is issued after completion, not before. If completion is recorded but no certificate appears, the course may not have a certificate template attached.',
      'An assignment past its due date stays in the list; it does not disappear.',
    ],
  },
  {
    name: 'Development Manager',
    path: '/DevelopmentManager',
    for: 'program administrators and HR administrators',
    what: 'Builds and assigns the learning and assessment side of the product: journeys, courses, signals (assessments, quizzes, surveys, pulse checks), and the assignments that put them in front of people.',
    gotchas: [
      'Assignments can target named people, a role audience, or a cohort. A person appears in an audience because their profile matches the criteria at the time of assignment, not because they were picked by hand.',
      'Editing a published course creates a new version; existing completions stay attached to the version they were completed against.',
    ],
  },
  {
    name: 'Performance Manager',
    path: '/PerformanceManager',
    for: 'HR administrators',
    what: 'Goals and OKRs, review cycles, one-to-ones, and the check-in configuration for the organisation.',
    gotchas: [
      'Goals belong to the person named on them. A goal assigned to someone appears in their list, not only the assigner\u2019s.',
      'A review cycle must be launched before participants see their tasks; a draft cycle is invisible to them.',
    ],
  },
  {
    name: 'Leadership Intelligence',
    path: '/Insights',
    for: 'executives, analysts, HR business partners and administrators',
    what: 'Organisation-level intelligence: how teams are trending, where attention is needed, and the reports that explain it.',
    gotchas: [
      'Aggregates are built from check-ins and goals. A group with no recent check-ins shows as "not enough data" rather than as a zero.',
      'Views are scoped by role and portfolio. A narrower view usually means the person\u2019s portfolio is narrower, not that data is missing.',
    ],
  },
  {
    name: 'Talent Manager',
    path: '/talent-manager',
    for: 'HR administrators and executives',
    what: 'Competencies, career paths, and the talent and succession side of the product.',
    gotchas: [
      'Succession records are highly restricted by design. Someone not seeing a role or a candidate is usually a permission decision, not a bug.',
    ],
  },
  {
    name: 'User Management',
    path: '/UserManagement',
    for: 'administrators',
    what: 'Inviting people, assigning roles, and managing who belongs to which organisation.',
    gotchas: [
      'A role change takes effect on the person\u2019s next page load; a screen that still looks wrong after a change is worth a refresh.',
      'Inviting someone does not grant access until they accept and sign in for the first time.',
    ],
  },
  {
    name: 'Report Manager',
    path: '/report-builder-mvp',
    for: 'administrators, analysts and executives',
    what: 'Builds and schedules reports from the data already in the product.',
    gotchas: [
      'A report only contains what the person running it is allowed to see.',
    ],
  },
  {
    name: 'Atreus in Teams',
    path: '/teams-integration',
    for: 'the platform operator, or someone the tenant has named',
    what: 'The Microsoft Teams connection: identity matching, which actions are live, and how synchronisation is configured.',
    gotchas: [
      'Nothing works in Teams until the tenant status is active. A pending or suspended tenant is refused by design.',
    ],
  },
  {
    name: 'Help & troubleshooting',
    path: '/help',
    for: 'everyone',
    what: 'Where you are now. Ask how something works, get walked through a fix, approve a small fix Atreus can run for you, or send the problem to the support team and follow its status.',
    gotchas: [
      'Atreus can only run the specific fixes listed in the app. It cannot edit arbitrary records or change permissions.',
      'Escalating creates a reference you can quote; the person who raised it can follow its status under My requests.',
    ],
  },
];

export const GLOBAL_GOTCHAS = [
  'A screen showing less than expected is usually a permission or scope decision, not missing data. Check the person\u2019s role and, for administrators, which organisation they are working in.',
  'Anything scoped to an organisation follows the organisation selected in the app, not the person\u2019s email domain.',
  'Nothing in the product deletes a person\u2019s historical records silently; if a record seems to have vanished, it is far more likely to be outside the current scope.',
];

function score(area: any, query: string, pagePath: string): number {
  let total = 0;
  const q = (query || '').toLowerCase();
  if (pagePath && area.path && (pagePath === area.path || pagePath.startsWith(`${area.path}/`))) {
    total += 10;
  }
  const haystack = `${area.name} ${area.what} ${area.for} ${(area.gotchas || []).join(' ')}`.toLowerCase();
  for (const word of q.split(/[^a-z0-9]+/).filter((w: string) => w.length > 3)) {
    if (haystack.includes(word)) total += 1;
  }
  return total;
}

/**
 * The slice of documentation the assistant should be given for this question:
 * the area the person is on, plus whichever areas their words point at. Bounded
 * so the prompt stays small and focused.
 */
export function buildKnowledgeContext({
  pagePath,
  role,
  query,
}: {
  pagePath?: string;
  role?: string | null;
  query?: string;
}): string {
  const ranked = APP_AREAS
    .map((area) => ({ area, weight: score(area, query || '', pagePath || '') }))
    .sort((a, b) => b.weight - a.weight);

  const chosen = ranked.filter((r) => r.weight > 0).slice(0, 4).map((r) => r.area);
  const areas = chosen.length ? chosen : ranked.slice(0, 2).map((r) => r.area);

  const roleLine = role && APP_ROLES[role] ? `The person asking is ${role} — ${APP_ROLES[role]}.` : '';

  const areaText = areas
    .map(
      (area) =>
        `### ${area.name} (${area.path})\nIntended for: ${area.for}\nWhat it is: ${area.what}\nThings that trip people up:\n${(area.gotchas || [])
          .map((g: string) => `- ${g}`)
          .join('\n')}`
    )
    .join('\n\n');

  return [
    roleLine,
    'Areas of the product:',
    areaText,
    'General rules that hold across the product:',
    GLOBAL_GOTCHAS.map((g) => `- ${g}`).join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');
}
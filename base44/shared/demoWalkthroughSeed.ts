import { daysAgo, hashUnit } from './demoSeedHelpers.ts';

/**
 * The rest of the walkthrough.
 *
 * A tenant seeder builds the operational truth — accounts, roster, check-ins,
 * seat economics. That is enough to prove the intelligence layer works, but it
 * leaves the development, review and recognition surfaces empty, and a buyer
 * asked to "picture it with your data" cannot picture an empty screen.
 *
 * This module fills those surfaces for one synthetic tenant, deterministically:
 * the same tenant rebuilt twice looks the same, so a walkthrough can be
 * rehearsed and repeated. Every record is written against the tenant's own
 * roster and the administrator driving the demo, so nothing points at a person
 * who does not exist.
 *
 * It only ever writes to the client_id it is given, and it clears only its own
 * entity types first — the operational data the tenant seeder owns is left
 * alone.
 */

const MARKER = 'Synthetic walkthrough record.';

// The surfaces this module owns. Clearing these before rebuilding is what makes
// a second run produce the same screen rather than a doubled one.
const OWNED = [
  'LearningResource', 'Course', 'CourseProgress', 'Journey', 'JourneyEnrollment',
  'AssignedLearning', 'LearnerProgress', 'DevelopmentExperience', 'CoachingEngagement', 'ManagerPortfolio',
  'MeetingRecord', 'ReviewParticipant', 'PointTransaction', 'UserAchievement',
  'Notification', 'WeeklyCheckIn', 'CheckInLeaderNote', 'OrgBusinessGoal',
  'DecisionJournal', 'DelegationPlan', 'Assessment', 'AssessmentSubmission',
  'LeadershipProfileReport',
];

const COMPETENCIES = [
  'Situational Intelligence', 'Decision Making', 'Communication',
  'Relationship Management', 'Self Management', 'Performance Management',
];

function pick(list, seed, offset = 0) {
  if (!list.length) return null;
  return list[Math.floor(hashUnit(seed + offset) * list.length) % list.length];
}

function between(min, max, seed) {
  return Math.round(min + hashUnit(seed) * (max - min));
}

export async function seedWalkthroughSurfaces(svc, { clientId, driverEmail, tenantLabel }) {
  const created = {};
  const track = (entity, rows) => { created[entity] = rows.length; };

  // ── The people this walkthrough is told through ──────────────────────────
  const roster = await svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 200);
  const people = roster
    .map((r) => ({
      email: r.email,
      name: r.name || [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email,
      title: r.title || r.role_title || 'Team member',
      team: r.team || r.department || tenantLabel,
      manager: r.manager_email || driverEmail,
      is_leader: !!r.is_leader,
    }))
    .filter((p) => p.email);

  // Leaders and frontline staff both carry learning, journeys and assessments.
  // A leader's own card has to read like a user's, and the slices below take the
  // first few people, so the two kinds are interleaved rather than stacked —
  // otherwise every leader would sit past the cut and show nothing.
  const leaders = people.filter((p) => p.is_leader);
  const frontlinePeople = people.filter((p) => !p.is_leader);
  const learners = [];
  for (let i = 0; i < Math.max(leaders.length, frontlinePeople.length); i += 1) {
    if (leaders[i]) learners.push(leaders[i]);
    if (frontlinePeople[i]) learners.push(frontlinePeople[i]);
  }
  const driver = { email: driverEmail, name: 'Demo Administrator', title: 'Operations Director', team: tenantLabel, manager: driverEmail };
  const everyone = [driver, ...learners];

  if (learners.length === 0) {
    return { skipped: true, reason: 'No roster people to build a walkthrough around' };
  }

  // ── Clear this module's own surfaces ────────────────────────────────────
  await Promise.allSettled(OWNED.map((entity) => svc.entities[entity].deleteMany({ client_id: clientId })));

  // ── The library a journey is built from ─────────────────────────────────
  const resources = [
    { title: 'Reading the room before the shift starts', type: 'article', provider: 'Curiosity Led', duration_string: '8 min', difficulty_level: 'foundation' },
    { title: 'Having the hard conversation in ten minutes', type: 'video', provider: 'Curiosity Led', duration_string: '14 min', difficulty_level: 'practising' },
    { title: 'Coaching questions that do not lead the witness', type: 'article', provider: 'Curiosity Led', duration_string: '6 min', difficulty_level: 'practising' },
    { title: 'Load, recovery and the shape of a week', type: 'video', provider: 'Curiosity Led', duration_string: '11 min', difficulty_level: 'foundation' },
    { title: 'Handing on work without dropping it', type: 'article', provider: 'Curiosity Led', duration_string: '9 min', difficulty_level: 'embedding' },
    { title: 'What good looks like on this account', type: 'guide', provider: 'Curiosity Led', duration_string: '12 min', difficulty_level: 'foundation' },
  ].map((r, i) => ({
    ...r,
    description: `${MARKER} ${r.title}.`,
    content: `A short, practical read used in the ${tenantLabel} walkthrough.`,
    competencies: [COMPETENCIES[i % COMPETENCIES.length]],
    leadership_level: 'Mid-Level Manager',
    tags: ['walkthrough', 'leadership'],
    is_active: true,
    access: 'all',
    client_id: clientId,
  }));
  const resourceRows = await svc.entities.LearningResource.bulkCreate(resources);
  track('LearningResource', resourceRows);

  // ── A course with lessons, and people part-way through it ───────────────
  // A lesson points at a real library resource, so the course player has
  // something to open rather than a placeholder.
  const lesson = (resource, id) => ({
    id,
    content_type: 'resource',
    reference_id: resource.id,
    reference_title: resource.title,
    title: resource.title,
    gate: false,
  });

  const courseRows = await svc.entities.Course.bulkCreate([
    {
      client_id: clientId,
      title: 'Frontline coaching essentials',
      description: `${MARKER} A four-lesson course on coaching a shift team without adding to their load.`,
      status: 'published',
      access_mode: 'assigned',
      pacing: 'self_paced',
      leadership_level: 'Mid-Level Manager',
      estimated_duration_minutes: 55,
      points_value: 40,
      tags: ['walkthrough', 'coaching'],
      modules: [
        {
          id: 'module-1',
          title: 'Why coaching beats fixing',
          lessons: [lesson(resourceRows[0], 'lesson-1'), lesson(resourceRows[1], 'lesson-2')],
        },
        {
          id: 'module-2',
          title: 'The ten-minute conversation',
          lessons: [lesson(resourceRows[2], 'lesson-3'), lesson(resourceRows[4], 'lesson-4')],
        },
      ],
    },
    {
      client_id: clientId,
      title: 'Handling a difficult return to work',
      description: `${MARKER} A short course on the conversation nobody wants to have.`,
      status: 'published',
      access_mode: 'assigned',
      pacing: 'self_paced',
      leadership_level: 'Senior Manager',
      estimated_duration_minutes: 35,
      points_value: 25,
      tags: ['walkthrough', 'wellbeing'],
      modules: [{ id: 'module-1', title: 'Preparing', lessons: [lesson(resourceRows[3], 'lesson-1')] }],
    },
  ]);
  track('Course', courseRows);

  const courseProgress = learners.slice(0, 5).map((person, i) => ({
    client_id: clientId,
    course_id: courseRows[i % courseRows.length].id,
    course_title: courseRows[i % courseRows.length].title,
    learner_email: person.email,
    learner_name: person.name,
    status: i === 0 ? 'completed' : 'in_progress',
    completed_lessons: (i === 0 ? ['lesson-1', 'lesson-2', 'lesson-3', 'lesson-4'] : ['lesson-1'])
      .map((lessonId, n) => ({ lesson_id: lessonId, completed_at: new Date(daysAgo(6 - n) + 'T09:00:00Z').toISOString() })),
    overall_percentage: i === 0 ? 100 : between(20, 70, person.email),
    enrolled_at: daysAgo(20 - i),
    completed_at: i === 0 ? daysAgo(4) : undefined,
    assigned_by: driverEmail,
    due_date: daysAgo(-10),
  }));
  track('CourseProgress', courseProgress);
  await svc.entities.CourseProgress.bulkCreate(courseProgress);

  // ── Journeys people are actually walking ────────────────────────────────
  const journeyRows = await svc.entities.Journey.bulkCreate([
    {
      client_id: clientId,
      title: 'First ninety days as a shift lead',
      description: `${MARKER} A structured start for someone stepping into their first leadership role.`,
      author_email: driverEmail,
      status: 'active',
      type: 'learning_path',
      template_category: 'leadership',
      template_tags: ['walkthrough', 'onboarding'],
      estimated_duration_days: 90,
      target_competencies: ['Situational Intelligence', 'Performance Management'],
      learning_items: resourceRows.slice(0, 3).map((r) => ({ resource_id: r.id, title: r.title, provider: r.provider, status: 'not_started' })),
      experiences: [
        { title: 'Shadow a peer shift lead for a week', type: 'stretch_project', description: 'Sit alongside an experienced lead through a full rotation.', status: 'planned', expected_impact: 6 },
        { title: 'Run the morning huddle unaided', type: 'leadership_opportunity', description: 'Own the first fifteen minutes of the day for two weeks.', status: 'planned', expected_impact: 5 },
      ],
      step_order: resourceRows.slice(0, 3).map((r) => `resource:${r.id}`),
      assigned_to_emails: learners.slice(0, 3).map((p) => p.email),
      points_value: 120,
    },
    {
      client_id: clientId,
      title: 'Holding a steady team through peak season',
      description: `${MARKER} Load management and recognition across the busiest eight weeks of the year.`,
      author_email: driverEmail,
      status: 'active',
      type: 'curriculum',
      template_category: 'operations',
      template_tags: ['walkthrough', 'load'],
      estimated_duration_days: 56,
      target_competencies: ['Self Management', 'Relationship Management'],
      learning_items: resourceRows.slice(3, 6).map((r) => ({ resource_id: r.id, title: r.title, provider: r.provider, status: 'not_started' })),
      experiences: [{ title: 'Peer recognition round', type: 'leadership_opportunity', description: 'Name one person a week whose work went unseen.', status: 'planned', expected_impact: 7 }],
      assigned_to_emails: learners.slice(3, 6).map((p) => p.email),
      points_value: 80,
    },
  ]);
  track('Journey', journeyRows);

  const enrollmentRows = learners.map((person, i) => {
    const journey = journeyRows[i % journeyRows.length];
    const percentage = between(10, 90, person.email);
    return {
      journey_id: journey.id,
      user_email: person.email,
      client_id: clientId,
      enrolled_date: daysAgo(28 - i),
      enrolled_by: driverEmail,
      status: percentage >= 100 ? 'completed' : percentage > 0 ? 'in_progress' : 'not_started',
      completion_percentage: percentage,
      started_date: daysAgo(25 - i),
      due_date: daysAgo(-21),
    };
  });
  track('JourneyEnrollment', enrollmentRows);
  await svc.entities.JourneyEnrollment.bulkCreate(enrollmentRows);

  // ── Assigned learning with due dates people can miss ────────────────────
  const assigned = learners.map((person, i) => ({
    client_id: clientId,
    user_email: person.email,
    learning_resource_id: resourceRows[i % resourceRows.length].id,
    assigned_by: driverEmail,
    title: resourceRows[i % resourceRows.length].title,
    description: `${MARKER} Assigned as part of the ${journeyRows[i % journeyRows.length].title} journey.`,
    priority: i % 3 === 0 ? 'high' : 'medium',
    due_date: daysAgo(i % 2 === 0 ? -5 : 3),
    status: i === 1 ? 'completed' : 'not_started',
    completion_date: i === 1 ? daysAgo(2) : undefined,
    points_value: 15,
  }));
  track('AssignedLearning', assigned);
  await svc.entities.AssignedLearning.bulkCreate(assigned);

  // ── Shelf progress, so a team's growth reads as started and finished ─────
  // The team growth view counts what each person has started and completed, so
  // every learner gets a few resources part-way through rather than a blank bar.
  const shelfProgress = learners.flatMap((person, i) =>
    resourceRows.slice(0, 3).map((resource, r) => {
      const percentage = between(20, 100, `${person.email}-${r}`);
      const status = percentage >= 90 ? 'completed' : percentage >= 35 ? 'in_progress' : 'not_started';
      return {
        user_email: person.email,
        client_id: clientId,
        learning_resource_id: resource.id,
        status,
        progress_percentage: status === 'completed' ? 100 : percentage,
        last_accessed_date: new Date(`${daysAgo(i + r + 1)}T09:00:00Z`).toISOString(),
        completed_date: status === 'completed' ? new Date(`${daysAgo(i + r + 1)}T17:00:00Z`).toISOString() : undefined,
        notes: [],
        bookmarks: [],
      };
    })
  );
  track('LearnerProgress', shelfProgress);
  await svc.entities.LearnerProgress.bulkCreate(shelfProgress);

  // ── Development experiences and the coaching behind them ────────────────
  const experiences = learners.slice(0, 5).map((person, i) => ({
    user_email: person.email,
    client_id: clientId,
    title: ['Leadership coaching engagement', 'Cross-functional stretch project', 'Peer mentoring circle', 'Conference attendance', 'Volunteer leadership'][i],
    description: `${MARKER} Planned development for ${person.name}.`,
    type: ['leadership_coaching', 'stretch_project', 'mentorship', 'conference_event', 'volunteer_leadership'][i],
    status: ['in_progress', 'planned', 'completed', 'planned', 'in_progress'][i],
    planned_month: daysAgo(30 - i * 6).slice(0, 7),
    start_date: daysAgo(30 - i * 6),
    competencies: [COMPETENCIES[i % COMPETENCIES.length]],
    expected_impact: between(4, 9, person.email),
    provider_or_sponsor: 'Curiosity Led',
    reflection_notes: i === 2 ? 'The most useful part was watching someone else run the conversation.' : undefined,
  }));
  track('DevelopmentExperience', experiences);
  await svc.entities.DevelopmentExperience.bulkCreate(experiences);

  const engagements = learners.slice(0, 3).map((person, i) => ({
    client_id: clientId,
    coach_email: driverEmail,
    coachee_email: person.email,
    title: `Coaching for ${person.name}`,
    description: `${MARKER} A six-session engagement focused on ${COMPETENCIES[i]}.`,
    engagement_type: '1on1_coaching',
    status: i === 0 ? 'completed' : 'active',
    start_date: daysAgo(60 - i * 10),
    target_end_date: daysAgo(-30),
    total_sessions_planned: 6,
    sessions_completed: i === 0 ? 6 : between(2, 5, person.email),
    competency_focus: [COMPETENCIES[i]],
    overall_progress: between(30, 95, person.email),
    risk_level: i === 1 ? 'medium' : 'low',
    confidentiality_level: 'confidential',
    goals: [
      { id: 'goal-1', title: 'Hold the hard conversation earlier', status: 'in_progress', progress_percentage: between(20, 80, person.email) },
      { id: 'goal-2', title: 'Stop absorbing the team’s load', status: 'in_progress', progress_percentage: between(20, 70, person.email + 'g') },
    ],
  }));
  track('CoachingEngagement', engagements);
  await svc.entities.CoachingEngagement.bulkCreate(engagements);

  // ── Who a manager can see ───────────────────────────────────────────────
  const accounts = await svc.entities.CustomerAccount.filter({ client_id: clientId }, '-created_date', 20);
  const portfolios = accounts.slice(0, 3).map((account) => ({
    client_id: clientId,
    manager_email: driverEmail,
    manager_name: driver.name,
    customer_account_id: account.id,
    customer_account_name: account.name,
    portfolio_role: 'account_manager',
    effective_from: daysAgo(180),
    is_active: true,
    notes: MARKER,
  }));
  track('ManagerPortfolio', portfolios);
  if (portfolios.length) await svc.entities.ManagerPortfolio.bulkCreate(portfolios);

  // ── One-to-ones that happened, and the ones that did not ────────────────
  const meetings = learners.slice(0, 6).map((person, i) => ({
    client_id: clientId,
    manager_email: driverEmail,
    employee_email: person.email,
    attendee_name: person.name,
    meeting_date: daysAgo(2 + i * 7),
    start_time: '10:00',
    duration_minutes: 30,
    recurrence: 'fortnightly',
    title: `One-to-one with ${person.name}`,
    status: i === 0 ? 'scheduled' : 'completed',
    agenda_items: [
      { id: 'a1', text: 'How the week actually went', completed: i !== 0 },
      { id: 'a2', text: 'What is blocking you', completed: i !== 0 },
      { id: 'a3', text: 'One thing to change', completed: false },
    ],
    discussion_points: i === 0 ? [] : [`${MARKER} Load came up twice; the roster change is the live issue.`],
    decisions: i === 0 ? undefined : 'Move the huddle to the start of the shift.',
    commitments: i === 0 ? [] : [
      { id: 'c1', action: 'Raise the roster change with the account lead', owner: 'manager', due_date: daysAgo(-5), status: 'open' },
      { id: 'c2', action: 'Try the new handover note for a week', owner: 'employee', due_date: daysAgo(-7), status: 'open' },
    ],
    debrief_completed: i !== 0,
  }));
  track('MeetingRecord', meetings);
  await svc.entities.MeetingRecord.bulkCreate(meetings);

  // ── A review cycle mid-flight ───────────────────────────────────────────
  const participants = learners.slice(0, 5).map((person, i) => ({
    client_id: clientId,
    review_cycle_id: 'demo-cycle-current',
    employee_email: person.email,
    employee_name: person.name,
    manager_email: driverEmail,
    peer_emails: learners.filter((p) => p.email !== person.email).slice(0, 2).map((p) => p.email),
    self_assessment_due: daysAgo(-7),
    manager_review_due: daysAgo(-14),
    status: ['awaiting_self', 'awaiting_manager', 'in_conversation', 'completed', 'awaiting_self'][i],
    final_rating: i === 3 ? 4 : undefined,
    conversation_completed_at: i === 3 ? daysAgo(3) : undefined,
    release_status: i === 3 ? 'released' : 'held',
  }));
  track('ReviewParticipant', participants);
  await svc.entities.ReviewParticipant.bulkCreate(participants);

  // ── Recognition, which is what makes a manager surface feel alive ───────
  const points = learners.slice(0, 6).map((person, i) => ({
    client_id: clientId,
    user_email: person.email,
    given_by_email: i % 2 === 0 ? driverEmail : learners[(i + 1) % learners.length].email,
    points_amount: between(10, 60, person.email),
    transaction_type: i % 2 === 0 ? 'manager_award' : 'peer_award',
    reason: ['Held the shift together on a short-staffed night', 'Caught a process gap before it reached the customer', 'Coached a new starter through their first week'][i % 3],
  }));
  track('PointTransaction', points);
  await svc.entities.PointTransaction.bulkCreate(points);

  const achievements = everyone.map((person, i) => ({
    user_email: person.email,
    client_id: clientId,
    total_points: between(120, 900, person.email),
    current_level: between(2, 6, person.name),
    points_to_next_level: between(20, 180, person.email + 'n'),
    current_streak_days: between(0, 24, person.email + 's'),
    longest_streak_days: between(10, 40, person.email + 'l'),
    last_activity_date: daysAgo(i % 4),
    earned_badges: [{ name: 'Steady hand', earned_at: daysAgo(12) }, { name: 'First ninety', earned_at: daysAgo(30) }].slice(0, (i % 2) + 1),
    recent_activities: [{ label: 'Completed a journey step', at: daysAgo(i + 1) }],
  }));
  track('UserAchievement', achievements);
  await svc.entities.UserAchievement.bulkCreate(achievements);

  // ── Notifications: nudges, reminders and a proactive insight ────────────
  const notifications = [
    { type: 'nudge', title: 'Two people on Apex have not checked in this week', message: 'Participation dropped from 82% to 64% since Monday. A short prompt usually recovers it.', priority: 'high', action_url: '/team' },
    { type: 'goal_deadline', title: 'A goal is due in three days', message: 'Reduce repeat contact on the Cobalt account — currently at 71%.', priority: 'medium', action_url: '/my-performance' },
    { type: 'learning_assigned', title: 'New learning assigned', message: 'Frontline coaching essentials was added to your development.', priority: 'low', action_url: '/my-development' },
    { type: 'atreus_checkin', title: 'Atreus noticed a pattern', message: 'Load has been high for four of the last five days. Worth a conversation before it becomes absence.', priority: 'medium', action_url: '/today' },
    { type: 'reminder', title: 'One-to-one tomorrow at 10:00', message: 'Your agenda has one open item from last time.', priority: 'low', action_url: '/one-on-ones' },
  ].map((n, i) => ({
    client_id: clientId,
    user_email: driverEmail,
    ...n,
    status: i < 2 ? 'sent' : 'pending',
    is_read: i > 3,
    sent_at: i < 2 ? daysAgo(i) : undefined,
    scheduled_for: i >= 2 ? daysAgo(-(i - 1)) : undefined,
  }));
  track('Notification', notifications);
  await svc.entities.Notification.bulkCreate(notifications);

  // ── Weekly reflections and the notes a manager left behind ──────────────
  const weekly = learners.slice(0, 4).map((person, i) => ({
    client_id: clientId,
    employee_email: person.email,
    manager_email: driverEmail,
    week_of: daysAgo(7 + i * 7),
    accomplishments: `${MARKER} Cleared the backlog on the tracking queue and covered two shifts.`,
    next_priority: ['Rebalance the queue across shifts', 'Finish the coaching course', 'Book the account review'][i % 3],
    energy_level: between(2, 5, person.email),
    help_needed: i === 0 ? 'Cover for the Thursday handover.' : undefined,
    feedback_to_give: 'The handover notes have got noticeably clearer.',
    manager_notes: 'Good week. The load is showing though.',
    manager_reviewed: i !== 0,
    reviewed_together: i !== 0,
  }));
  track('WeeklyCheckIn', weekly);
  await svc.entities.WeeklyCheckIn.bulkCreate(weekly);

  const leaderNotes = learners.slice(0, 4).map((person, i) => ({
    client_id: clientId,
    leader_email: driverEmail,
    leader_name: driver.name,
    subject_email: person.email,
    subject_name: person.name,
    scope: 'person',
    check_in_date: daysAgo(i + 1),
    check_in_type: i % 2 === 0 ? 'morning' : 'evening',
    note: `${MARKER} Steady but carrying more than they say. Worth a check-in about the roster change.`,
    shared_with_subject: false,
  }));
  track('CheckInLeaderNote', leaderNotes);
  await svc.entities.CheckInLeaderNote.bulkCreate(leaderNotes);

  // ── The business goals everything cascades from ─────────────────────────
  const businessGoals = [
    { title: 'Hold attrition below the contract ceiling on every account', target_metric: 'Voluntary attrition %', progress: 68, quarter: 'Q1' },
    { title: 'Raise frontline check-in participation above 80%', target_metric: 'Weekly participation %', progress: 74, quarter: 'Q1' },
    { title: 'Cut repeat contact volume by a fifth', target_metric: 'Repeat contacts per 100', progress: 41, quarter: 'Q2' },
  ].map((g) => ({
    client_id: clientId,
    ...g,
    description: `${MARKER} A company objective the tenant's goals cascade from.`,
    linked_competencies: [COMPETENCIES[0]],
    business_impact: 'Directly affects the account margin and the renewal conversation.',
    due_date: daysAgo(-60),
    is_active: true,
  }));
  track('OrgBusinessGoal', businessGoals);
  await svc.entities.OrgBusinessGoal.bulkCreate(businessGoals);

  // ── Decisions, with the reasoning still attached ────────────────────────
  const decisions = [
    { text: 'Move the morning huddle to the start of the shift', scope: 'team', type: 'operational', rationale: 'Two people were arriving after the huddle and missing the plan.', confidence: 7, status: 'reviewed' },
    { text: 'Decline the weekend overtime request', scope: 'team', type: 'people', rationale: 'The team has been at high load for three weeks; the risk of losing two people outweighs the cover.', confidence: 6, status: 'decided' },
    { text: 'Take the Cobalt account escalation in-house', scope: 'org', type: 'strategic', rationale: 'The escalation is relationship, not process, and it is costing the renewal.', confidence: 5, status: 'decided' },
  ].map((d, i) => ({
    client_id: clientId,
    user_email: driverEmail,
    decision_text: d.text,
    decision_scope: d.scope,
    decision_type: d.type,
    rationale: d.rationale,
    confidence: String(d.confidence),
    status: d.status,
    options_considered: 'Keep it as it is; hand it to the account lead; change it now and review in a fortnight',
    tradeoffs_accepted: ['Short-term disruption for a steadier team'],
    next_step: 'Review at the next one-to-one.',
    review_date: daysAgo(-14 + i * 3),
    week_of: daysAgo(10 + i * 5),
    dqi_state: 'complete',
    dqi_completeness: between(60, 95, d.text),
  }));
  track('DecisionJournal', decisions);
  await svc.entities.DecisionJournal.bulkCreate(decisions);

  // ── What a manager handed on ────────────────────────────────────────────
  const delegations = learners.slice(0, 4).map((person, i) => ({
    client_id: clientId,
    user_email: driverEmail,
    task_name: ['Weekly roster build', 'Account performance pack', 'New starter onboarding', 'Shift handover notes'][i],
    task_context: `${MARKER} Currently owned by the manager; the point is to grow someone else.`,
    delegatee_name: person.name,
    delegatee_email: person.email,
    skill_level: ['developing', 'capable', 'developing', 'capable'][i],
    development_goal: 'Build ownership so the manager can stop being the bottleneck.',
    success_criteria: 'Delivered twice without review.',
    check_in_date: daysAgo(-7 - i),
    status: ['in_progress', 'completed', 'planned', 'in_progress'][i],
  }));
  track('DelegationPlan', delegations);
  await svc.entities.DelegationPlan.bulkCreate(delegations);

  // ── Leadership Index results, and the profile written from them ─────────
  // Every leader carries a Leadership Index result, because a leader's card
  // shows their own score the way a user's does; a few frontline staff are
  // assessed alongside them.
  const assessedPeople = [
    ...learners.filter((p) => p.is_leader),
    ...learners.filter((p) => !p.is_leader).slice(0, 5),
  ];
  const assessments = assessedPeople.map((person, i) => {
    const overall = between(52, 88, person.email);
    return {
      client_id: clientId,
      email: person.email,
      response_id: `demo-${clientId.slice(-6)}-${i}`,
      submission_ts: new Date(daysAgo(20 - i * 2) + 'T10:00:00Z').toISOString(),
      overall_pct: overall,
      si_pct: between(45, 90, person.email + 'si'),
      dm_pct: between(45, 90, person.email + 'dm'),
      comm_pct: between(45, 90, person.email + 'cm'),
      rm_pct: between(45, 90, person.email + 'rm'),
      sm_pct: between(45, 90, person.email + 'sm'),
      pm_pct: between(45, 90, person.email + 'pm'),
      band_overall: overall >= 75 ? 'Strong' : overall >= 60 ? 'Developing' : 'Emerging',
      archetype_label: ['Steady operator', 'Quiet driver', 'Front-foot leader'][i % 3],
      status: 'complete',
    };
  });
  track('Assessment', assessments);
  const assessmentRows = await svc.entities.Assessment.bulkCreate(assessments);

  // ── The custom signals people actually responded to ─────────────────────
  const submissions = learners.slice(0, 4).map((person, i) => ({
    client_id: clientId,
    user_email: person.email,
    custom_assessment_id: `demo-signal-${i + 1}`,
    assessment_title: ['Leading under load', 'Difficult conversations', 'Coaching a peer', 'Shift handover quality'][i],
    leadership_level: 'Mid-Level Manager',
    sector: tenantLabel,
    submission_date: daysAgo(18 - i * 3),
    status: 'completed',
    score: between(18, 40, person.email),
    max_score: 45,
    percentage: between(48, 92, person.email + 'p'),
    passed: true,
    passing_score_percentage: 60,
  }));
  track('AssessmentSubmission', submissions);
  await svc.entities.AssessmentSubmission.bulkCreate(submissions);

  const profiles = assessmentRows.slice(0, 3).map((a, i) => ({
    client_id: clientId,
    user_email: a.email,
    assessment_id: a.id,
    archetype: a.archetype_label,
    status: 'complete',
    leadership_dna: {
      headline: `${a.archetype_label} — steady under load, slower to redistribute it`,
      unique_value: 'Holds a shift together when it is short-staffed, without raising their voice.',
      description: `${MARKER} Reads the room early, acts late, and absorbs the pressure in between.`,
    },
    behavioral_patterns: {
      decision_making: 'Gathers quietly, then decides in one conversation.',
      decision_questions: ['What would I need to believe for the other option to be right?'],
      communication_style: 'Plain and short; calm when the room is not.',
      communication_phrases: ['Let me come back to you on that.'],
      daily_approach: [{ label: 'Walks the floor before the huddle', when: 'morning' }],
    },
    stress_analysis: {
      triggers: [{ trigger: 'Two absences on the same shift' }],
      early_stage: ['Shorter answers'],
      moderate_stage: ['Takes the work back rather than delegating it'],
      high_stage: ['Stops raising problems upward'],
      recovery_strategies: [{ strategy: 'Name one thing to hand on before the shift starts' }],
    },
    blind_spots: {
      primary: {
        title: 'Absorbing pressure instead of redistributing it',
        why_it_happens: 'Taking the work back feels faster in the moment.',
        how_it_shows_up: ['Load reported high while delegation stays low.'],
        solutions: ['Hand one task on each week and review it at the one-to-one.'],
      },
    },
    daily_practices: {
      morning: ['Name one thing to hand on'],
      midday: ['Check the load on the shift, not just the queue'],
      evening: ['Write the one thing that went well for someone else'],
    },
    competency_insights: [{
      competency: COMPETENCIES[i],
      score: a.overall_pct,
      strength_narrative: 'Steady and trusted by the shift.',
      growth_area: 'Says the difficult thing later than it needs saying.',
    }],
    development_plan: [
      { competency: COMPETENCIES[i], actionable_steps: 'Pair with a peer lead for a fortnight, then own the huddle.' },
    ],
  }));
  track('LeadershipProfileReport', profiles);
  if (profiles.length) await svc.entities.LeadershipProfileReport.bulkCreate(profiles);

  return { created, people: learners.length };
}
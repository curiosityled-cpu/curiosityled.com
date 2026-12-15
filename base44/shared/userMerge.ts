/**
 * Merging one person's second account into their main one.
 *
 * The same human can end up with two accounts (a personal address and a work
 * one, a re-invite, a rename). Merging moves everything that belongs to the
 * second account onto the account being kept, carries their client memberships
 * and customer assignments across, and then closes the second account. Nothing
 * is deleted until the records have moved.
 */

// Records that belong to the person: they move to the account being kept.
const OWNED: { entity: string; fields: string[] }[] = [
  { entity: 'ActiveSession', fields: ['user_email'] },
  { entity: 'AgentAction', fields: ['user_email'] },
  { entity: 'AiUsageDaily', fields: ['user_email'] },
  { entity: 'AssessmentInsights', fields: ['user_email'] },
  { entity: 'AssessmentSubmission', fields: ['user_email'] },
  { entity: 'AssignedLearning', fields: ['user_email'] },
  { entity: 'AtreusActionAudit', fields: ['user_email'] },
  { entity: 'AtreusConversationTurn', fields: ['user_email'] },
  { entity: 'AtreusMemorySummary', fields: ['user_email'] },
  { entity: 'Certificate', fields: ['user_email'] },
  { entity: 'Certification', fields: ['user_email'] },
  { entity: 'ConversationState', fields: ['user_email'] },
  { entity: 'DailyCheckIn', fields: ['user_email'] },
  { entity: 'DecisionJournal', fields: ['user_email'] },
  { entity: 'DevelopmentExperience', fields: ['user_email'] },
  { entity: 'DevelopmentPlan', fields: ['user_email'] },
  { entity: 'ExternalAssessmentResult', fields: ['user_email'] },
  { entity: 'ExternalLearningRecord', fields: ['user_email'] },
  { entity: 'Goal', fields: ['user_email'] },
  { entity: 'HelpConversation', fields: ['user_email'] },
  { entity: 'JourneyEnrollment', fields: ['user_email'] },
  { entity: 'LeadershipProfileReport', fields: ['user_email'] },
  { entity: 'LearnerProgress', fields: ['user_email'] },
  { entity: 'LearningCertificate', fields: ['user_email'] },
  { entity: 'LearningRecommendation', fields: ['user_email'] },
  { entity: 'LoginHistory', fields: ['user_email'] },
  { entity: 'ManagerMemory', fields: ['user_email'] },
  { entity: 'ManagerPulse', fields: ['user_email'] },
  { entity: 'ManagerTrends', fields: ['user_email'] },
  { entity: 'Notification', fields: ['user_email'] },
  { entity: 'PointTransaction', fields: ['user_email'] },
  { entity: 'PositionAssignment', fields: ['user_email'] },
  { entity: 'ProfileDataConflict', fields: ['user_email'] },
  { entity: 'ScheduledReport', fields: ['user_email'] },
  { entity: 'SupportCase', fields: ['user_email'] },
  { entity: 'SyncState', fields: ['user_email'] },
  { entity: 'TonePreference', fields: ['user_email'] },
  { entity: 'UserAchievement', fields: ['user_email'] },
  { entity: 'UserActivity', fields: ['user_email'] },
  { entity: 'UserBadge', fields: ['user_email'] },
  { entity: 'UserPreference', fields: ['user_email'] },
  { entity: 'WeeklyCheckIn', fields: ['employee_email'] },
  { entity: 'MeetingRecord', fields: ['employee_email'] },
  { entity: 'ReviewParticipant', fields: ['employee_email'] },
  { entity: 'ReviewCalibration', fields: ['employee_email'] },
];

// Records elsewhere that name this person as someone else's manager, coach or
// delegatee: they keep pointing at a real person, now the surviving account.
const REFERENCES: { entity: string; fields: string[] }[] = [
  { entity: 'ICRoster', fields: ['manager_email'] },
  { entity: 'Cohort', fields: ['manager_email'] },
  { entity: 'ManagerPortfolio', fields: ['manager_email'] },
  { entity: 'ReviewParticipant', fields: ['manager_email'] },
  { entity: 'ReviewCalibration', fields: ['manager_email'] },
  { entity: 'WeeklyCheckIn', fields: ['manager_email'] },
  { entity: 'MeetingRecord', fields: ['manager_email'] },
  { entity: 'HRBPIntervention', fields: ['manager_email'] },
  { entity: 'UserProfile', fields: ['manager_email'] },
  { entity: 'DelegationPlan', fields: ['delegatee_email'] },
  { entity: 'Goal', fields: ['coach_email'] },
  { entity: 'DevelopmentExperience', fields: ['coach_email'] },
  { entity: 'CoachingEngagement', fields: ['coach_email', 'coachee_email'] },
  { entity: 'CoachingSession', fields: ['coach_email', 'coachee_email'] },
];

// Profile facts copied onto the surviving account only where it has none, so a
// merge never overwrites what the person already has.
const GAP_FIELDS = [
  'current_role',
  'role_tier',
  'role_track',
  'department',
  'manager_email',
  'start_date',
  'leadership_start_date',
  'sector',
  'custom_role_id',
  'partner_id',
];

async function moveField(base44: any, entity: string, field: string, from: string, to: string, counts: any) {
  const api = base44.asServiceRole.entities[entity];
  if (!api) return;
  const matched = await api.count({ [field]: from }).catch(() => 0);
  if (!matched) return;
  await api.updateMany({ [field]: from }, { $set: { [field]: to } });
  counts[`${entity}.${field}`] = (counts[`${entity}.${field}`] || 0) + matched;
}

export async function mergeUserInto(base44: any, params: {
  primary: any;
  duplicate: any;
  actorEmail: string;
}) {
  const { primary, duplicate, actorEmail } = params;
  const from = duplicate.email;
  const to = primary.email;
  const counts: Record<string, number> = {};

  // 1. The person's own records.
  for (const { entity, fields } of OWNED) {
    for (const field of fields) {
      await moveField(base44, entity, field, from, to, counts);
    }
  }

  // 2. Check-ins are per day and type: the same day recorded on both accounts
  //    would be counted twice, so the surviving account's copy is kept.
  const checkIns = await base44.asServiceRole.entities.DailyCheckIn.filter({ user_email: to });
  const seen = new Set<string>();
  const duplicateCheckIns: string[] = [];
  for (const row of checkIns) {
    const key = `${row.check_in_date}|${row.check_in_type}`;
    if (seen.has(key)) duplicateCheckIns.push(row.id);
    else seen.add(key);
  }
  if (duplicateCheckIns.length) {
    await base44.asServiceRole.entities.DailyCheckIn.deleteMany({ id: { $in: duplicateCheckIns } });
    counts['DailyCheckIn.duplicates_removed'] = duplicateCheckIns.length;
  }

  // 3. References from other people's records.
  for (const { entity, fields } of REFERENCES) {
    for (const field of fields) {
      await moveField(base44, entity, field, from, to, counts);
    }
  }

  // 4. People who reported to the second account now report to the kept one.
  const reports = await base44.asServiceRole.entities.User.filter({ manager_email: from });
  for (const person of reports || []) {
    await base44.asServiceRole.entities.User.update(person.id, { manager_email: to });
  }
  if (reports?.length) counts['User.manager_email'] = reports.length;

  // 5. Customer assignments — one row per customer, so a customer already on the
  //    surviving account is not duplicated.
  const assignments = await base44.asServiceRole.entities.EmployeeAssignment.filter({
    employee_email: from,
    employee_type: 'app_user',
  });
  if (assignments?.length) {
    const existing = await base44.asServiceRole.entities.EmployeeAssignment.filter({
      employee_email: to,
      employee_type: 'app_user',
    });
    const alreadyOn = new Set(existing.map((r: any) => r.customer_account_id));
    const drop: string[] = [];
    const move: any[] = [];
    for (const row of assignments) {
      if (alreadyOn.has(row.customer_account_id)) drop.push(row.id);
      else move.push({ id: row.id, employee_email: to, employee_name: primary.full_name || primary.display_name || '' });
    }
    if (drop.length) {
      await base44.asServiceRole.entities.EmployeeAssignment.deleteMany({ id: { $in: drop } });
    }
    if (move.length) {
      await base44.asServiceRole.entities.EmployeeAssignment.bulkUpdate(move);
    }
    counts['EmployeeAssignment'] = move.length;
  }

  // 6. The person's profile record moves only when the surviving account has none.
  const primaryProfiles = await base44.asServiceRole.entities.UserProfile.filter({ email: to });
  if (!primaryProfiles?.length) {
    const duplicateProfiles = await base44.asServiceRole.entities.UserProfile.filter({ email: from });
    for (const profile of duplicateProfiles || []) {
      await base44.asServiceRole.entities.UserProfile.update(profile.id, {
        email: to,
        base44_user_id: primary.id,
      });
      counts['UserProfile'] = (counts['UserProfile'] || 0) + 1;
    }
  }

  // 7. The surviving account keeps every client the two of them belonged to.
  const listOf = (u: any) => {
    const list = Array.isArray(u?.client_ids) ? u.client_ids : [];
    if (list.length) return list;
    return u?.client_id ? [u.client_id] : [];
  };
  const clientIds = [...new Set([...listOf(primary), ...listOf(duplicate)])];
  const primaryUpdate: any = {};
  if (clientIds.length && clientIds.length !== listOf(primary).length) {
    primaryUpdate.client_ids = clientIds;
    primaryUpdate.client_id = primary.client_id || clientIds[0];
  }
  for (const field of GAP_FIELDS) {
    if (!primary[field] && duplicate[field]) primaryUpdate[field] = duplicate[field];
  }
  if (Object.keys(primaryUpdate).length) {
    await base44.asServiceRole.entities.User.update(primary.id, primaryUpdate);
    counts['User.updated'] = 1;
  }

  // 8. Close the second account. It is suspended rather than deleted, so the
  //    history that still names it stays readable and the merge can be undone.
  const closedAt = new Date().toISOString();
  await base44.asServiceRole.entities.User.update(duplicate.id, {
    account_status: 'suspended',
    account_suspended_at: closedAt,
    account_suspended_by: actorEmail,
    account_suspended_reason: `Merged into ${to}`,
    data: { ...(duplicate.data || {}), merged_into_email: to, merged_at: closedAt },
  });

  const totalMoved = Object.entries(counts)
    .filter(([key]) => !key.endsWith('duplicates_removed') && key !== 'User.updated')
    .reduce((sum, [, value]) => sum + value, 0);

  return { counts, totalMoved, mergedInto: to };
}
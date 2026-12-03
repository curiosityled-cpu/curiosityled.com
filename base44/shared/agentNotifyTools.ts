/**
 * Agent notification tools — extracted from invokeAgent for notification
 * authorization. These run under the service role, so who may notify whom is
 * decided here: managers and administrators reach their whole organization,
 * everyone else only themselves. Without that gate a plain employee could send
 * spoofed meeting invitations and goal assignments to every colleague.
 */

import { getOrgEmails } from './orgScope.ts';

// The same policy the reminder and learning-assignment tools enforce.
const NOTIFY_ROLES = [
  'User Level 2',
  'User Level 3',
  'Admin Level 1',
  'Admin Level 2',
  'Super Administrator',
  'Partner Business Administrator',
  'Platform Admin',
];

export async function executeScheduleCalendarEvent(base44: any, user: any, params: any) {
  const { title, description, startTime, durationMinutes, attendeeEmails = [] } = params;

  // Security: only managers/admins may invite other people; anyone else may only
  // put an event on their own calendar, so meeting invitations cannot be spoofed.
  const invitees = NOTIFY_ROLES.includes(user.app_role) ? attendeeEmails : [user.email];

  // Create notification for the event organizer
  const notification = await base44.asServiceRole.entities.Notification.create({
    user_email: user.email,
    type: '1on1_scheduled',
    title: `Calendar Event: ${title}`,
    message: `Event scheduled for ${new Date(startTime).toLocaleString()}. Duration: ${durationMinutes} minutes.${invitees.length > 0 ? ` Attendees: ${invitees.join(', ')}` : ''}`,
    scheduled_for: startTime,
    priority: 'medium',
    status: 'pending',
  });

  // Security: restrict attendees to caller's org (prevents cross-tenant spoofing)
  const orgEmails = await getOrgEmails(base44, user);
  const attendeeNotifications = [];
  for (const email of invitees.filter((e: string) => e === user.email || orgEmails.has(e))) {
    if (email === user.email) continue;
    attendeeNotifications.push(
      await base44.asServiceRole.entities.Notification.create({
        user_email: email,
        type: '1on1_scheduled',
        title: `Meeting Invitation: ${title}`,
        message: `${user.full_name} has scheduled "${title}" for ${new Date(startTime).toLocaleString()}. Duration: ${durationMinutes} minutes.`,
        scheduled_for: startTime,
        priority: 'medium',
        status: 'pending',
      }),
    );
  }

  return {
    message: `Event "${title}" scheduled for ${new Date(startTime).toLocaleString()}${invitees.length > 0 ? ` with ${invitees.length} attendee(s)` : ''}`,
    notification_id: notification.id,
    attendee_notifications: attendeeNotifications.length,
    note: 'Calendar event reminders created for all participants.',
  };
}

export async function executeBulkCreateGoals(base44: any, user: any, params: any) {
  const { goals, assignToEmails: raw = [] } = params;

  // Security: only managers/admins may assign goals to other people; anyone else
  // may only create goals for themselves, so goal notifications cannot be spoofed.
  const requested = NOTIFY_ROLES.includes(user.app_role) ? raw : [user.email];

  // Security: restrict assignees to caller's org (prevents cross-tenant injection).
  const orgEmails = await getOrgEmails(base44, user);
  const assignToEmails = requested.filter((e: string) => e === user.email || orgEmails.has(e));

  const createdGoals = [];
  for (const goalData of goals) {
    const goal = await base44.entities.Goal.create({
      title: goalData.title,
      description: goalData.description || '',
      timeframe_end: goalData.timeframeEnd || null,
      assigned_to_emails: assignToEmails,
      status: 'active',
      progress: 0,
      client_id: user.client_id,
    });
    createdGoals.push(goal);
    for (const email of assignToEmails) {
      await base44.asServiceRole.entities.Notification.create({
        user_email: email,
        type: 'goal_assignment',
        title: 'New Goal Assigned',
        message: `${user.full_name} has assigned you a goal: "${goalData.title}"`,
        scheduled_for: new Date().toISOString(),
        priority: 'medium',
        status: 'pending',
        related_entity_type: 'Goal',
        related_entity_id: goal.id,
      });
    }
  }

  return {
    message: `Successfully created ${createdGoals.length} goal(s)${assignToEmails.length > 0 ? ` and assigned to ${assignToEmails.length} user(s)` : ''}`,
    goal_ids: createdGoals.map((g: any) => g.id),
    count: createdGoals.length,
  };
}
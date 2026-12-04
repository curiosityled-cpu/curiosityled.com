/**
 * Runs one allowlisted Help-mode fix.
 *
 * Every action here is written to touch one person's own records and nothing
 * else. The caller never supplies a record id, a filter or a field value — only
 * the action key and whose records it applies to — so there is no way to widen
 * an action from the outside. Shared by the person's own approval flow and by
 * the support console, so both run exactly the same code.
 */
import { getHelpAction } from './helpAccess.ts';

const MAX_BATCHES = 5;

export async function executeHelpAction({
  base44,
  actionKey,
  targetUserEmail,
}: {
  base44: any;
  actionKey: string;
  targetUserEmail: string;
}): Promise<{ ok: boolean; message: string }> {
  const action = getHelpAction(actionKey);
  if (!action) return { ok: false, message: 'That fix is not one this app can run.' };
  if (!targetUserEmail) return { ok: false, message: 'No person was identified for this fix.' };

  if (actionKey === 'mark_own_notifications_read') {
    let cleared = 0;
    let more = true;
    let guard = 0;

    while (more && guard < MAX_BATCHES) {
      const before = await base44.asServiceRole.entities.Notification.count({
        user_email: targetUserEmail,
        is_read: false,
      });
      if (!before) break;

      const res = await base44.asServiceRole.entities.Notification.updateMany(
        { user_email: targetUserEmail, is_read: false },
        { $set: { is_read: true } }
      );
      cleared += before;
      more = !!res?.has_more;
      guard += 1;
    }

    if (!cleared) {
      return { ok: true, message: 'There were no unread notifications, so nothing needed clearing.' };
    }
    return { ok: true, message: `${cleared} notification${cleared === 1 ? '' : 's'} marked as read.` };
  }

  if (actionKey === 'resend_own_due_reminder') {
    const page = await base44.asServiceRole.entities.CourseProgress.filter(
      { learner_email: targetUserEmail, status: { $ne: 'completed' } },
      { sort: 'due_date', limit: 10 }
    );
    const items = page?.items || [];
    const now = Date.now();

    const overdue = items.filter((p: any) => {
      if (!p.due_date) return false;
      if (p.waiver_status && p.waiver_status !== 'none') return false;
      return new Date(p.due_date).getTime() < now;
    });

    if (!overdue.length) {
      return {
        ok: false,
        message: 'Nothing on that learning record is overdue, so there is no reminder to send.',
      };
    }

    const top = overdue[0];
    await base44.asServiceRole.entities.Notification.create({
      user_email: targetUserEmail,
      type: 'reminder',
      title: 'Learning due date reminder',
      message: `“${top.course_title || 'A course'}” is past its due date${
        top.due_date ? ` (${top.due_date})` : ''
      }. Open Develop to pick it back up.`,
      priority: 'high',
      status: 'pending',
      is_read: false,
      action_url: '/my-development',
    });

    return { ok: true, message: `Reminder sent for “${top.course_title || 'the overdue course'}”.` };
  }

  return { ok: false, message: 'That fix is not one this app can run.' };
}
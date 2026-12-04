/**
 * Point awarding for the in-app agent (Atreus) tool `awardPointsToUser`.
 *
 * This tool mints points, so it enforces the policy itself instead of trusting
 * the agent, the model, or a replayed confirmation token:
 *   - only managers and administrators may award at all;
 *   - the amount must be a positive whole number within a sane cap;
 *   - the recipient must be inside the caller's own scope (an admin's tenant, a
 *     Platform Admin's any tenant, a manager's direct reports);
 *   - the downstream function is called with the CALLER's credentials, never the
 *     service role, so awardPoints / giveManagerPoints evaluate the real caller's
 *     role, tenant and weekly budget rather than the app-owner service identity.
 */
import { getOrgEmails, getDirectReportEmails } from "./orgScope.ts";

const ADMIN_ROLES = ['Platform Admin', 'Super Administrator', 'Admin Level 1', 'Admin Level 2'];
const MANAGER_ROLES = ['User Level 2', 'User Level 3'];

export async function executeAwardPointsToUser(base44: any, user: any, params: any) {
  const { userEmail, pointsAmount, reason } = params || {};

  const isAdmin = ADMIN_ROLES.includes(user?.app_role);
  const isManager = MANAGER_ROLES.includes(user?.app_role);
  if (!isAdmin && !isManager) {
    return { message: 'You do not have permission to award points.' };
  }

  // A negative or fractional amount could erase or inflate another balance.
  const points = Number(pointsAmount);
  if (!Number.isInteger(points) || points <= 0 || points > 10000) {
    return { message: 'Points must be a whole number between 1 and 10,000.' };
  }

  const recipient = String(userEmail || '').trim().toLowerCase();
  if (!recipient) return { message: 'A recipient email is required.' };

  if (isAdmin) {
    const orgEmails = await getOrgEmails(base44, user);
    const allowed = new Set([...orgEmails].map((e) => String(e || '').toLowerCase()));
    if (user.app_role !== 'Platform Admin' && !allowed.has(recipient)) {
      return { message: 'You can only award points within your organization.' };
    }
  } else {
    const directReports = await getDirectReportEmails(base44, user);
    if (!directReports.has(recipient)) {
      return { message: 'You can only award points to your own team members.' };
    }
  }

  let response: any;
  try {
    response = isAdmin
      ? await base44.functions.invoke('awardPoints', {
          user_email: recipient,
          points_amount: points,
          transaction_type: 'admin_award',
          reason,
          given_by_email: user.email,
        })
      : await base44.functions.invoke('giveManagerPoints', {
          team_member_email: recipient,
          points_amount: points,
          reason: reason || 'Awarded via Atreus',
        });
  } catch (error: any) {
    return { message: `Points were not awarded: ${error?.message || 'the request was refused'}` };
  }
  if (response?.data?.error) {
    return { message: `Points were not awarded: ${response.data.error}` };
  }

  await base44.asServiceRole.entities.Notification.create({
    user_email: recipient,
    type: 'milestone',
    title: `🎉 You earned ${points} points!`,
    message: `${user.full_name} awarded you ${points} points: ${reason}`,
    scheduled_for: new Date().toISOString(),
    priority: 'medium',
  });

  return {
    message: `Awarded ${points} points to ${recipient} for: ${reason}`,
    points_awarded: points,
    recipient,
  };
}
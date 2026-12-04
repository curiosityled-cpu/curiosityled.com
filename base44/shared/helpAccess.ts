/**
 * Who may do what in Help mode.
 *
 * Two separate questions live here, and they must never be answered by the
 * browser:
 *
 *  1. May this person review other people's support conversations? Today that is
 *     the Platform Admin role and nothing else. A delegated "Platform Support"
 *     role is deliberately NOT created or activated — when it is introduced, its
 *     role name is added to SUPPORT_REVIEW_ROLES and every caller of
 *     canReviewSupport() starts honouring it in one place, without the new role
 *     inheriting any other administrator power.
 *
 *  2. Which fixes may Help mode carry out? Only the actions registered in
 *     HELP_ACTIONS, each of which is written to touch one person's own records
 *     and nothing else. There is no generic "write this record" path, so the
 *     assistant can never be talked into an arbitrary change.
 */

export const SUPPORT_REVIEW_ROLES: string[] = ['Platform Admin'];

export function appRoleOf(user: any): string | null {
  if (!user) return null;
  return user.app_role || user.data?.app_role || user.role || null;
}

export function isPlatformAdmin(user: any): boolean {
  return appRoleOf(user) === 'Platform Admin';
}

export function canReviewSupport(user: any): boolean {
  return SUPPORT_REVIEW_ROLES.includes(appRoleOf(user) as string);
}

/**
 * The complete set of fixes Help mode may offer. Adding an entry here is the
 * only way to make a new fix available; the model can choose among them but
 * cannot invent one, and it never supplies the label, scope or wording the
 * person approves — those come from here.
 */
export const HELP_ACTIONS: Record<string, any> = {
  mark_own_notifications_read: {
    key: 'mark_own_notifications_read',
    label: 'Mark all of your notifications as read',
    description:
      'Clears the unread badge by marking every notification addressed to you as read. Nothing is deleted, and new notifications still arrive normally.',
    scope: 'Your own notifications only',
    impact: 'Your unread count goes to zero',
    reversible: true,
    self_service: true,
    support_repair: false,
  },
  resend_own_due_reminder: {
    key: 'resend_own_due_reminder',
    label: 'Send one reminder for overdue learning',
    description:
      'Sends a single reminder notification for the course on the learning record that is past its due date, so it is easy to pick back up. It does not change the course, the due date, or any other record.',
    scope: 'One person\u2019s own overdue learning only',
    impact: 'One reminder notification to that person',
    reversible: true,
    self_service: true,
    support_repair: true,
  },
};

export function getHelpAction(key: string) {
  if (!key || typeof key !== 'string') return null;
  return HELP_ACTIONS[key] || null;
}

/** What the screen is allowed to see about an action — never internal flags. */
export function publicActionView(key: string) {
  const action = getHelpAction(key);
  if (!action) return null;
  return {
    key: action.key,
    label: action.label,
    description: action.description,
    scope: action.scope,
    impact: action.impact,
    reversible: action.reversible,
  };
}

/**
 * Strips credentials out of anything that will be stored, prompted or emailed.
 * People paste keys and codes into help chats; those must not reach a transcript
 * a reviewer can read or a model can be asked about.
 */
export function redactSecrets(text: string): string {
  return String(text || '')
    .replace(
      /((?:api[_\s-]?key|secret|access[_\s-]?token|refresh[_\s-]?token|client[_\s-]?secret|password|passwd|pwd)\s*[:=]\s*)(\S+)/gi,
      '$1[redacted]'
    )
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, '[redacted]')
    .replace(/((?:code|otp|pin)\s*(?:is|:)\s*)\d{4,8}/gi, '$1[redacted]');
}
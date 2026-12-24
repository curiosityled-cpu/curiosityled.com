/**
 * The leadership layer of a synthetic demo tenant.
 *
 * A demonstration tenant is built around a frontline roster, and frontline staff
 * never hold an account — they check in by link. On its own that leaves the
 * reporting chart with one registered manager and nothing above them, which
 * cannot show how the platform reads a real hierarchy: a supervisor who owns a
 * shift, a manager who owns a service line, a director who owns a function, a VP
 * who owns functions, and an executive at the top of it.
 *
 * Registered logins cannot be minted from code, so these people are written as
 * roster identities — the same store the frontline uses. That store already
 * carries a job title, the client's own tier and track, and the manager each
 * person reports to, which is exactly what a reporting line is. The chart then
 * reads one connected hierarchy from the executive team down through the
 * frontline, and no sign-in is implied for anyone in it.
 *
 * Demonstration identities only: they are marked as demo by their address, they
 * are never emailed a check-in card, and they are removed with the rest of the
 * tenant's demo data when it is rebuilt.
 */

import { slugify, tierForTitle } from './demoSeedHelpers.ts';

export type DemoLeader = {
  key: string;
  name: string;
  title: string;
  department: string;
  leadership_level: string;
  /** Key of the leader this person reports to; omit for the top of the tree. */
  reports_to?: string;
  /** Customer account or service line the person owns, used for check-in weight. */
  account?: string | null;
  participation?: number;
  /** Shift or unit label, when the person owns one. */
  team?: string;
};

export const LEADERSHIP_LEVELS = {
  executive: 'Level 5 (Leading Organizations)',
  vp: 'Level 4 (Leading Functions)',
  director: 'Level 3 (Leading Managers)',
  manager: 'Level 3 (Leading Managers)',
  supervisor: 'Level 2 (Leading Others)',
};

export function demoLeaderEmail(domain: string, name: string): string {
  return `${slugify(name).replace(/-/g, '.')}@${domain}`;
}

/**
 * Writes the leadership layer, in the order given, so each person's manager
 * already exists when they are created. Idempotent: a person who is already on
 * the roster is updated in place rather than duplicated.
 */
export async function seedLeadershipLayer({
  svc,
  clientId,
  domain,
  rootManagerEmail,
  leaders,
  taxonomy,
  sector,
  driverEmail,
}: {
  svc: any;
  clientId: string;
  domain: string;
  rootManagerEmail: string;
  leaders: DemoLeader[];
  taxonomy: any;
  sector: string;
  driverEmail: string;
}): Promise<{ byKey: Record<string, any>; records: any[] }> {
  const byKey: Record<string, any> = {};
  const records: any[] = [];

  for (const leader of leaders) {
    const email = demoLeaderEmail(domain, leader.name);
    const managerEmail =
      (leader.reports_to && byKey[leader.reports_to]?.email) || rootManagerEmail;
    const profile = tierForTitle(taxonomy, leader.title);

    const fields = {
      client_id: clientId,
      name: leader.name,
      email,
      job_title: leader.title,
      role_tier: profile.tier,
      role_track: profile.track,
      profile_source: 'manual',
      department: leader.department,
      team: leader.team || leader.department,
      industry: sector,
      manager_email: managerEmail,
      is_active: true,
      // A demonstration leader is never sent a check-in card: the address is not
      // real, and their history is seeded directly instead.
      check_in_enabled: false,
      preferred_channel: 'both',
      source_system: 'manual',
      created_by_email: driverEmail,
    };

    const existing = await svc.entities.ICRoster.filter(
      { client_id: clientId, email },
      '-created_date',
      1
    ).catch(() => []);
    const record = existing[0]
      ? await svc.entities.ICRoster.update(existing[0].id, fields)
      : await svc.entities.ICRoster.create({ ...fields, web_access_token: crypto.randomUUID() });

    const entry = { ...leader, email, profile, ic: record };
    byKey[leader.key] = entry;
    records.push(entry);
  }

  console.log(
    `Leadership layer: ${records.length} roster identities written for ${clientId} by ${driverEmail}`
  );
  return { byKey, records };
}

/**
 * Removes the demonstration identities a rebuild owns. Only the addresses this
 * leadership layer itself defines are touched, so no real roster member of the
 * tenant can be deleted by a rebuild.
 */
export async function clearLeadershipLayer({
  svc,
  clientId,
  domain,
  leaders,
}: {
  svc: any;
  clientId: string;
  domain: string;
  leaders: DemoLeader[];
}): Promise<number> {
  const emails = new Set(leaders.map((leader) => demoLeaderEmail(domain, leader.name)));
  const rows = await svc.entities.ICRoster.filter({ client_id: clientId }, '-created_date', 500).catch(() => []);
  const demoPeople = (rows || []).filter((row: any) =>
    emails.has(String(row.email || '').toLowerCase())
  );
  for (const person of demoPeople) {
    await svc.entities.ICRoster.delete(person.id).catch(() => null);
  }
  return demoPeople.length;
}
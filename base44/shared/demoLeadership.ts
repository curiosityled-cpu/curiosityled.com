/**
 * The leadership layer of a demonstration tenant.
 *
 * A registered login cannot be created from code — a person joins the platform
 * through an invitation — so the leaders of a demo tenant are seeded as roster
 * identities: people with a role profile, a manager, and their own check-ins.
 *
 * Their reporting line runs from the person driving the walkthrough, down
 * through the executive, vice-president, director, manager and supervisor
 * layers, to the frontline. That is what makes the chart connected at every
 * level instead of a flat list of frontline staff hanging under one account.
 *
 * Everything here is deterministic: the same definitions always produce the
 * same people, emails and reporting lines, so a rebuild lands on a known state.
 */
import { daysAgo, slugify, tierForTitle } from './demoSeedHelpers.ts';

export interface DemoLeader {
  /** Stable key this person is referenced by inside their tenant's seed. */
  key: string;
  name: string;
  title: string;
  /** 'driver' for the top layer, otherwise the key of the person above them. */
  reports_to: string;
  department: string;
  team?: string;
  /** Customer account / service line key, when the role owns one. */
  account?: string | null;
  participation?: number;
}

/** The address a demo person is reached at. Never a real mailbox. */
export function demoEmail(name: string, domain: string): string {
  return `${slugify(name).replace(/-/g, '.')}@${domain}`;
}

/**
 * Fold a tenant's leadership tiers and title mappings into the taxonomy it
 * already has, without disturbing it. The base profile a tenant copies from its
 * live counterpart stays exactly as it was; the leadership layers are added on
 * top, and re-running the seed never duplicates an entry.
 */
export function withLeadershipProfile(taxonomy: any, additions: any) {
  const base = taxonomy || {};
  const tierIds = new Set((base.tiers || []).map((t: any) => t.id));
  const trackIds = new Set((base.tracks || []).map((t: any) => t.id));
  const titles = new Set((base.title_mappings || []).map((m: any) => m.title));
  return {
    description: base.description || '',
    tiers: [...(base.tiers || []), ...(additions.tiers || []).filter((t: any) => !tierIds.has(t.id))],
    tracks: [...(base.tracks || []), ...(additions.tracks || []).filter((t: any) => !trackIds.has(t.id))],
    title_mappings: [
      ...(base.title_mappings || []),
      ...(additions.title_mappings || []).filter((m: any) => !titles.has(m.title)),
    ],
  };
}

interface SeedLeadershipArgs {
  svc: any;
  clientId: string;
  domain: string;
  industry: string;
  leaders: DemoLeader[];
  driverEmail: string;
  taxonomy: any;
  createdByEmail: string;
  accounts?: Record<string, any>;
}

/**
 * Write the leadership layer and return it, so the caller can point the
 * frontline at the right supervisor and give every leader their own check-ins.
 *
 * A leader is created in definition order, which is also the order the chain is
 * declared in: each person's manager has already been written by the time they
 * are, so the reporting line is never left pointing at somebody who is not there.
 */
export async function seedLeadership({
  svc,
  clientId,
  domain,
  industry,
  leaders,
  driverEmail,
  taxonomy,
  createdByEmail,
  accounts = {},
}: SeedLeadershipArgs) {
  const byKey = new Map<string, any>();
  const rows: any[] = [];

  for (const leader of leaders) {
    const email = demoEmail(leader.name, domain);
    const managerEmail =
      leader.reports_to === 'driver'
        ? driverEmail
        : byKey.get(leader.reports_to)?.email || driverEmail;
    const profile = tierForTitle(taxonomy, leader.title);
    const account = leader.account ? accounts[leader.account] : null;

    const ic = await svc.entities.ICRoster.create({
      client_id: clientId,
      name: leader.name,
      email,
      job_title: leader.title,
      role_tier: profile.tier,
      role_track: profile.track,
      profile_source: 'roster',
      department: leader.department,
      team: leader.team || leader.department,
      industry,
      manager_email: managerEmail,
      // A leader is not frontline: the product reads them as a person with a
      // team of their own, with their own goals, check-ins and development,
      // rather than as an IC delivering the queue.
      is_leader: true,
      is_active: true,
      // A demo leader never receives a check-in card: their address is a
      // placeholder. Their check-in history is seeded instead.
      check_in_enabled: false,
      preferred_channel: 'both',
      web_access_token: crypto.randomUUID(),
      source_system: 'manual',
      created_by_email: createdByEmail,
    });

    const row = { ...leader, email, ic, profile, manager_email: managerEmail };
    byKey.set(leader.key, row);
    rows.push(row);

    if (account) {
      await svc.entities.EmployeeAssignment.create({
        client_id: clientId,
        employee_email: email,
        employee_name: leader.name,
        employee_type: 'ic_roster',
        ic_roster_id: ic.id,
        customer_account_id: account.id,
        customer_account_name: account.name,
        role_on_account: leader.title,
        effective_from: daysAgo(365),
        is_active: true,
        shift_pattern: leader.team || leader.department,
      });
    }
  }

  return { rows, byKey };
}

const LEADER_GOALS = [
  'Hold a weekly 1:1 with every direct report',
  'Lift daily check-in participation across the team to 85%',
  'Close every open development conversation this quarter',
  'Get every new starter through their first thirty days',
  'Bring unplanned absence on the team down by a fifth',
  'Have a career conversation with each high performer',
];

/**
 * One goal each leader owns, beside the department goals the tenant already
 * carries. A leader is read the way a user is, and a user's card shows their own
 * work — an empty goal list would say the leader owns nothing.
 */
export async function seedLeaderGoals({ svc, clientId, rows }: { svc: any; clientId: string; rows: any[] }) {
  const goals = (rows || []).map((row: any, i: number) => {
    const title = LEADER_GOALS[i % LEADER_GOALS.length];
    return {
      client_id: clientId,
      user_email: row.email,
      title,
      description: `${title} — agreed for this quarter.`,
      goal_type: 'standard',
      timeframe_start: daysAgo(60),
      timeframe_end: daysAgo(-30),
      status: 'active',
      progress: 35 + ((i * 13) % 55),
      visibility: 'shared',
      view_type: 'table',
      department: row.department || '',
    };
  });
  if (goals.length === 0) return [];
  return svc.entities.Goal.bulkCreate(goals);
}

/** The address of the person above a leader, falling back to the driver. */
export function managerEmailFor(byKey: Map<string, any>, key: string | undefined, driverEmail: string): string {
  if (!key) return driverEmail;
  return byKey.get(key)?.email || driverEmail;
}

/** The person a seed wants, by key, or the driver when the key is unknown. */
export function emailForKey(byKey: Map<string, any>, key: string | undefined, driverEmail: string): string {
  return managerEmailFor(byKey, key, driverEmail);
}
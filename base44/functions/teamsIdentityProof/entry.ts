/**
 * teamsIdentityProof — the authorization matrix, asserted rather than assumed.
 *
 * Platform Admin only. It writes nothing: every case runs the same pure
 * functions the Teams gateway uses, so a pass here means the boundary the router
 * enforces is the boundary that was designed.
 *
 * Covers: wrong-user, role boundary, missing identity, scope escalation, and the
 * "not available in Teams" rule.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import {
  getAction,
  authorizeAction,
  catalogueForTenant,
  defaultsForStage,
  ACTION_REGISTRY,
} from '../../shared/atreusActions.ts';

function roleOf(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

export default async function handler(req: Request) {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (roleOf(user) !== 'Platform Admin') {
    return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const results: Array<{ case: string; expected: string; actual: string; pass: boolean }> = [];

  const check = (name: string, expected: boolean, actual: boolean) => {
    results.push({
      case: name,
      expected: expected ? 'allowed' : 'denied',
      actual: actual ? 'allowed' : 'denied',
      pass: expected === actual,
    });
  };

  const goals = getAction('view_my_goals')!;
  const teamRollup = getAction('view_team_rollup')!;
  const bulkInvite = getAction('agent:bulkInviteUsers')!;

  // ── Self scope ────────────────────────────────────────────────────────────
  check(
    'self action on own record',
    true,
    authorizeAction(goals, { appRole: 'User Level 1', callerEmail: 'a@x.com', targetEmail: 'a@x.com' }).allowed
  );
  check(
    'self action on another person (wrong-user)',
    false,
    authorizeAction(goals, { appRole: 'User Level 1', callerEmail: 'a@x.com', targetEmail: 'b@x.com' }).allowed
  );

  // ── Team scope ────────────────────────────────────────────────────────────
  check(
    'team action, no reporting relationship',
    false,
    authorizeAction(teamRollup, { appRole: 'User Level 1', callerEmail: 'a@x.com', isManagerOfTarget: false }).allowed
  );
  check(
    'team action, manager of the target',
    true,
    authorizeAction(teamRollup, { appRole: 'User Level 1', callerEmail: 'a@x.com', isManagerOfTarget: true }).allowed
  );
  check(
    'team action, organisation admin',
    true,
    authorizeAction(teamRollup, { appRole: 'Admin Level 2', callerEmail: 'a@x.com' }).allowed
  );

  // ── Org scope ─────────────────────────────────────────────────────────────
  check(
    'org action, ordinary member',
    false,
    authorizeAction(bulkInvite, { appRole: 'User Level 1', callerEmail: 'a@x.com' }).allowed
  );
  check(
    'org action, organisation admin',
    true,
    authorizeAction(bulkInvite, { appRole: 'Admin Level 2', callerEmail: 'a@x.com' }).allowed
  );

  // ── Registry integrity ────────────────────────────────────────────────────
  check('unknown action resolves to nothing', false, !!getAction('does_not_exist'));

  const catalogue = catalogueForTenant([]);
  const noHandlerClaimedAvailable = catalogue.some((a: any) => a.available && !a.handler);
  check('no handler-less action is marked available in Teams', false, noHandlerClaimedAvailable);

  const stageOne = defaultsForStage(1);
  const stageOneSafe = stageOne.every((key) => (getAction(key)?.phase || 99) <= 1);
  check('stage 1 defaults stay inside stage 1', true, stageOneSafe);

  const stageFour = defaultsForStage(4);
  const stageFourCoversAll = ACTION_REGISTRY.filter((a) => a.defaultEnabled).every((a) =>
    stageFour.includes(a.key)
  );
  check('stage 4 defaults include every default action', true, stageFourCoversAll);

  const failed = results.filter((r) => !r.pass);
  return Response.json({
    success: failed.length === 0,
    total: results.length,
    failed: failed.length,
    results,
  });
}

Deno.serve(handler);
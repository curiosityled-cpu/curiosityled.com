/**
 * getCheckInHistory — returns daily check-in history for the calling user
 * plus their direct reports.
 *
 * DailyCheckIn RLS is owner-only, so a manager cannot fetch team members'
 * check-ins through the client SDK. This function runs as the service role,
 * resolves the caller's reporting tree from User.data.manager_email only (never
 * the self-editable subordinate_emails list), fetches each person's recent
 * DailyCheckIn records, and returns them merged and sorted with owner names.
 *
 * No request body required — identity comes from auth.me().
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { resolveActingUser } from '../../shared/impersonation.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Proxying is a browser-side swap, so the person the screens are showing
    // arrives as `acting_as_email` and is verified against an open proxy
    // session before their own history is read.
    const body = await req.json().catch(() => ({}));
    const acting = await resolveActingUser(base44, user, body?.acting_as_email);
    if (!acting) {
      return Response.json(
        { error: 'Not authorized to act as this person' },
        { status: 403 }
      );
    }
    const actor = acting.user;

    const serviceBase44 = base44.asServiceRole;
    const userEmail = actor.email;

    // The caller's organisation is resolved on the server (selected client,
    // else home client), never read from a membership field. `client_id` is only
    // a hint, honoured for a platform principal, so a screen showing one client
    // reads that client's check-ins after the organisation is switched.
    const tenant = await resolveActiveClient(base44, actor, body?.client_id || null);
    const activeClientId = tenant.client_id || null;
    const isPlatformCaller = tenant.is_platform === true;
    const myName =
      actor?.data?.display_name || actor?.full_name || userEmail;

    // ── Resolve the full reporting tree (all descendants) ───────────────────
    // Traverse manager_email downward from the current user to collect direct
    // reports AND indirect reports, so "Everyone" shows check-ins from the
    // entire team hierarchy — not just the first level.
    const teamMembers = [];
    const seenEmails = new Set([userEmail.toLowerCase()]);

    // Build a manager → direct-reports lookup from all users
    const managerToReports = new Map();
    const userByEmail = new Map();
    try {
      const allUsers = await serviceBase44.entities.User.list(null, 500);
      for (const u of allUsers || []) {
        if (!u.email) continue;
        // The tree is built with the service role, so it must stay inside the
        // caller's resolved organisation: a manager_email that points at another
        // tenant would otherwise pull that tenant's check-ins into this response.
        // With no resolved organisation, only platform administrators may walk
        // the whole tree.
        const memberClient = u.client_id ?? u?.data?.client_id ?? null;
        if (activeClientId ? memberClient !== activeClientId : !isPlatformCaller) continue;
        userByEmail.set(u.email.toLowerCase(), u);
        const mgr = u?.data?.manager_email || u?.manager_email || '';
        if (mgr) {
          const key = mgr.toLowerCase();
          if (!managerToReports.has(key)) managerToReports.set(key, []);
          managerToReports.get(key).push(u);
        }
      }
    } catch (e) {
      console.warn('[getCheckInHistory] team resolve failed:', e.message);
    }

    // Frontline Staff are ICRoster records, not users, so their manager link only
    // exists there. Registering them here is what makes their check-ins appear
    // in the check-in page of the manager they report to.
    if (activeClientId) {
      try {
        const rosterRaw: any = await serviceBase44.entities.ICRoster
          .filter({ client_id: activeClientId }, null, 2000)
          .catch(() => []);
        const roster = Array.isArray(rosterRaw) ? rosterRaw : rosterRaw?.items || [];
        for (const r of roster) {
          const staffEmail = String(r?.email || '').toLowerCase();
          const staffManager = String(r?.manager_email || '').toLowerCase();
          if (!staffEmail || !staffManager) continue;
          if (!managerToReports.has(staffManager)) managerToReports.set(staffManager, []);
          managerToReports.get(staffManager).push({
            email: r.email,
            full_name: r.name || r.email,
            data: { manager_email: r.manager_email },
          });
        }
      } catch (e) {
        console.warn('[getCheckInHistory] roster resolve failed:', e.message);
      }
    }

    // A platform administrator working inside a client reads that client's
    // check-ins. Their own reporting line does not exist in that organisation,
    // so the tree below would list only themselves and switching client would
    // change nothing on screen. The organisation's own people are added, which
    // is what makes an organisation's check-ins readable to a platform principal.
    if (isPlatformCaller && activeClientId) {
      for (const u of userByEmail.values()) {
        const em = String(u.email || '').toLowerCase();
        if (!em || em === userEmail.toLowerCase() || seenEmails.has(em)) continue;
        seenEmails.add(em);
        teamMembers.push({
          email: u.email,
          name: u?.data?.display_name || u?.full_name || u.email,
        });
      }
    }

    // BFS down the reporting tree from the current user
    const queue = [userEmail.toLowerCase()];
    while (queue.length > 0) {
      const currentMgr = queue.shift();
      const reports = managerToReports.get(currentMgr) || [];
      for (const u of reports) {
        const em = u.email.toLowerCase();
        if (em === userEmail.toLowerCase()) continue;
        if (!seenEmails.has(em)) {
          seenEmails.add(em);
          teamMembers.push({
            email: u.email,
            name: u?.data?.display_name || u?.full_name || u.email,
          });
          queue.push(em);
        }
      }
    }

    // ── Fetch check-ins per email ────────────────────────────────────────────
    const nameByEmail = new Map();
    nameByEmail.set(userEmail.toLowerCase(), myName);
    for (const t of teamMembers) nameByEmail.set(t.email.toLowerCase(), t.name);

    const emails = [userEmail, ...teamMembers.map((t) => t.email)];
    const fetches = emails.map((em) =>
      serviceBase44.entities.DailyCheckIn.filter(
        { user_email: em },
        '-check_in_date',
        60
      )
        .then((rows) =>
          (rows || []).map((r) => ({
            ...r,
            owner_name: nameByEmail.get(em.toLowerCase()) || em,
            owner_email: em,
          }))
        )
        .catch(() => [])
    );
    const results = await Promise.all(fetches);
    const all = results
      .flat()
      .sort(
        (a, b) =>
          new Date(b.check_in_date || b.created_date) -
          new Date(a.check_in_date || a.created_date)
      );

    return Response.json({
      check_ins: all,
      team_members: teamMembers,
      is_manager: teamMembers.length > 0,
    });
  } catch (error) {
    console.error('[getCheckInHistory] error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
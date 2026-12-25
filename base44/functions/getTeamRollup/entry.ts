import { createClientFromRequest } from "npm:@base44/sdk@0.8.49";
import {
  buildReportingTree,
  deriveDirectReports,
} from "../../shared/teamHierarchy.ts";
import { resolveHRBPManagerEmails } from "../../shared/portfolioData.ts";
import { resolveActiveClient, tenantBlockedResponse, resolvePartnerClientIds } from "../../shared/tenantContext.ts";

// ── Leadership-level → Team Landscape layout tier ─────────────────────────
// Levels 1-5 mirror the Competency Matrix. "hipo" is treated as Level 1 for
// layout purposes (IC-style roster). Null/undefined → auto-detect from depth.
const LEVEL_TIER = {
  "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, hipo: 1,
};

function resolveLeaderLevel(user, allUsers) {
  const explicit = user?.leadership_level ?? user?.data?.leadership_level;
  if (explicit) {
    const str = String(explicit);
    // Handle "Level 5 (Leading Organizations)" format — extract the number.
    const match = str.match(/Level\s+(\d+)/i);
    if (match && LEVEL_TIER[match[1]]) return LEVEL_TIER[match[1]];
    if (str.toLowerCase().includes("hipo")) return LEVEL_TIER["hipo"];
    if (LEVEL_TIER[str]) return LEVEL_TIER[str];
  }
  // Auto-detect from reporting-tree depth (number of layers below this user).
  const tree = buildReportingTree(allUsers, user.email, 10);
  // depth = max generations below root (0 = no reports, 1 = only directs, etc.)
  let maxDepth = 0;
  for (const node of tree) {
    const d = node.depth ?? 0;
    if (d > maxDepth) maxDepth = d;
  }
  if (maxDepth === 0) return 1;          // no reports → Leading Self
  if (maxDepth === 1) return 2;          // only directs, no managers below → Leading Others
  if (maxDepth === 2) return 3;          // managers of managers → Leading Managers
  if (maxDepth === 3) return 4;          // function-level → Leading Functions
  return 5;                              // org-level → Leading Organizations
}

// Build a per-direct-report subtree aggregate card.
// For each direct report, compute rolled-up health across everyone in their
// reporting subtree (inclusive).
function buildSubtreeCards(allUsers, directReports, goals, journeys, assessments, checkins, kpis) {
  const byManager = new Map();
  for (const u of allUsers) {
    if (!u.email) continue;
    const key = u.manager_email;
    if (!key) continue;
    if (!byManager.has(key)) byManager.set(key, []);
    byManager.get(key).push(u);
  }

  // Recursive subtree email collector
  const collectSubtree = (email, seen = new Set()) => {
    if (!email || seen.has(email)) return [];
    seen.add(email);
    const children = byManager.get(email) || [];
    let all = [email];
    for (const child of children) {
      all = all.concat(collectSubtree(child.email, seen));
    }
    return all;
  };

  return directReports.map((dr) => {
    const subtreeEmails = collectSubtree(dr.email);
    const subtreeSet = new Set(subtreeEmails);
    const sGoals = goals.filter((g) => subtreeSet.has(g.created_by));
    const sJourneys = journeys.filter((j) => subtreeSet.has(j.user_email));
    const sAssessments = assessments.filter((a) => subtreeSet.has(a.email));
    const sCheckins = checkins.filter((c) => subtreeSet.has(c.employee_email));
    const gCompleted = sGoals.filter((g) => g.status === "completed").length;
    const scored = sAssessments.filter((a) => a.overall_pct != null);
    const avgPct = scored.length > 0
      ? Math.round(scored.reduce((s, a) => s + (a.overall_pct || 0), 0) / scored.length)
      : null;
    const participation = subtreeEmails.length > 0
      ? Math.round((new Set(sCheckins.map((c) => c.employee_email)).size / subtreeEmails.length) * 100)
      : 0;

    // At-risk count within subtree (excluding the lead themselves)
    const subtreeMembers = allUsers.filter((u) => subtreeSet.has(u.email) && u.email !== dr.email);
    const atRiskCount = subtreeMembers.filter((m) => {
      const mGoals = sGoals.filter((g) => g.created_by === m.email);
      const mAssess = sAssessments.filter((a) => a.email === m.email);
      const mCheckins = sCheckins.filter((c) => c.employee_email === m.email);
      if (mAssess.length === 0) return true;
      if (mAssess[0]?.overall_pct != null && mAssess[0].overall_pct < 60) return true;
      if (mGoals.length === 0) return true;
      if (mCheckins.length === 0) return true;
      return false;
    }).length;

    return {
      email: dr.email,
      full_name: dr.full_name,
      current_role: dr.current_role,
      subtree_size: subtreeEmails.length,
      goals: {
        total: sGoals.length,
        completed: gCompleted,
        completion_pct: sGoals.length > 0 ? Math.round((gCompleted / sGoals.length) * 100) : 0,
      },
      journeys: {
        enrolled: sJourneys.length,
        in_progress: sJourneys.filter((j) => j.status === "in_progress").length,
        completed: sJourneys.filter((j) => j.status === "completed").length,
      },
      assessments: {
        count: scored.length,
        avg_overall_pct: avgPct,
      },
      checkins: { participation_pct: participation },
      at_risk_count: atRiskCount,
      kpis: (kpis || []).filter((k) => k.owner_email === dr.email).map((k) => ({
        id: k.id,
        title: k.title,
        current_value: k.current_value,
        target_value: k.target_value,
        unit: k.unit,
        progress: k.progress,
        direction: k.direction,
        status: k.status,
      })),
    };
  });
}

// Synthesize a Team Pulse narrative from structured signals via InvokeLLM.
async function synthesizeTeamPulse(base44, signals, clientId) {
  const { at_risk_count, stalled_goals, checkin_gap, avg_assessment_pct, subtree_cards } = signals;
  const prompt = `You are an executive coach reviewing a manager's team pulse for the week.
Synthesize a single situational read in 2-3 sentences. Lead with a headline count of who/what needs attention this week, then 1-2 sentences of context. Be direct, warm, and specific. Do not use bullet points or headers.

Team signals:
- People needing attention (at-risk): ${at_risk_count}
- Stalled or overdue goals: ${stalled_goals}
- Check-in participation gap (people who haven't checked in): ${checkin_gap}
- Average assessment score across team: ${avg_assessment_pct ?? "no data"}%
- Direct reports: ${subtree_cards.length}

Return only the synthesized paragraph.`;
  try {
    const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          headline: { type: "string" },
          body: { type: "string" },
        },
        required: ["headline", "body"],
      },
    });
    return { headline: res.headline, body: res.body };
  } catch (e) {
    console.warn("Team Pulse synthesis failed:", e.message);
    return null;
  }
}

/**
 * getTeamRollup — role-aware team rollup spanning the full reporting tree.
 *
 * Scope resolution (tree-driven):
 *  - Platform Admin:                enterprise scope, full detail (always — needed to build/configure).
 *  - Analyst:                       enterprise scope, aggregated-only (no individual scores).
 *  - Partner Business Administrator: enterprise scope across partner clients, full detail.
 *  - HRBP:                          portfolio scope, full detail.
 *  - All other roles with a reporting tree: vertical scope, directs-only detail.
 *      This fires the per-function subtree card grid for User Level 2, Executive,
 *      Admin Level 1/2, Super Administrator, and any deep-tree leader.
 *  - Roles whose reporting tree is empty (except User Level 2): fall back to
 *      enterprise scope, full detail so they still see the org.
 *
 * Response includes scope_type, detail_level, scope_label, scope_size, detail_size,
 * members (per-member stats — empty when aggregated-only), aggregates, at_risk,
 * subtree_cards (per-direct-report rolled-up health for Level 3+ vertical scope), kpis.
 */
const ROLE_CONFIG = {
  "User Level 2": true,
  Analyst: true,
  Executive: true,
  HRBP: true,
  "Admin Level 1": true,
  "Admin Level 2": true,
  "Super Administrator": true,
  "Platform Admin": true,
  "Partner Business Administrator": true,
};

const emptyAggregates = () => ({
  goals: { total: 0, completed: 0, in_progress: 0, completion_pct: 0 },
  journeys: { enrolled: 0, in_progress: 0, completed: 0 },
  assessments: { count: 0, avg_overall_pct: 0, completion_rate: 0 },
  checkins: { total_submitted: 0, participation_pct: 0 },
  kpis: [],
});

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me();
    if (!currentUser) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const role = currentUser.app_role;
    if (!ROLE_CONFIG[role]) return Response.json({ error: "Insufficient permissions" }, { status: 403 });

    // The active tenant is resolved on the server from the selection the screen
    // holds, never trusted from it directly. Everything below — the reporting
    // tree, the roster, the aggregates and the KPIs — is scoped to that tenant,
    // so a card never rolls up another organisation's people or history.
    const body = await req.json().catch(() => ({}));
    const requestedClientId = typeof body?.client_id === "string" ? body.client_id : null;
    const tenant = await resolveActiveClient(base44, currentUser, requestedClientId);
    if (tenant.blocked) return tenantBlockedResponse(tenant);
    const clientId =
      tenant.client_id || currentUser.client_id || currentUser.data?.client_id || null;
    // Security: a partner's portfolio is resolved server-side from the partner
    // record (user.partner_id → Client.partner_id). partner_client_ids lives on
    // the self-editable profile, so it is never an authorization boundary.
    const pbaClientIds =
      role === "Partner Business Administrator"
        ? await resolvePartnerClientIds(base44, currentUser)
        : [];
    const clientOf = (u) => u?.client_id || u?.data?.client_id || null;
    // Legacy rows written before tenant stamping carry no client_id; they stay
    // readable for their own tenant's members, while another tenant's rows drop.
    const inTenant = (rows) =>
      !clientId ? rows : rows.filter((r) => !r.client_id || r.client_id === clientId);

    const allUsersRaw = await base44.asServiceRole.entities.User.list(500);
    const allUsers =
      role === "Partner Business Administrator"
        ? allUsersRaw.filter((u) => pbaClientIds.includes(clientOf(u)))
        : clientId
          ? allUsersRaw.filter((u) => clientOf(u) === clientId)
          : allUsersRaw;

    // ── Resolve leadership level (explicit field or auto from depth) ──
    const leaderLevel = resolveLeaderLevel(currentUser, allUsers);

    // ── Resolve scope + detail ────────────────────────────────────────
    // Platform Admin always sees the full enterprise (needed to build/configure
    // the platform). HRBP uses portfolio scope. Analyst uses enterprise/aggregated.
    // Partner BA uses enterprise across partner clients. All other roles with a
    // reporting tree use vertical scope so the per-function subtree card grid
    // renders for deep-tree leaders. Roles whose tree is empty (except User Level 2)
    // fall back to enterprise so they still see the org instead of a blank page.
    const FORCE_ENTERPRISE = ["Platform Admin", "Analyst", "Partner Business Administrator"];
    // A screen that reads the caller's own reporting line can ask for it
    // explicitly. The enterprise roles stay enterprise by default (they need
    // the org to configure it), but Perform can ask for the leader's own tree
    // so those roles get their team view too. An empty tree answers with an
    // empty vertical scope rather than the whole enterprise.
    const wantsTeamScope = body?.scope === "team";
    let scopeType;
    let detailLevel;
    let scopeLabel;
    let treeEmails = [];

    if (role === "HRBP") {
      scopeType = "portfolio";
      detailLevel = "full";
      scopeLabel = "My Portfolio";
    } else if (FORCE_ENTERPRISE.includes(role) && !wantsTeamScope) {
      scopeType = "enterprise";
      detailLevel = role === "Analyst" ? "aggregated" : "full";
      scopeLabel = "Enterprise";
    } else {
      treeEmails = buildReportingTree(allUsers, currentUser.email, 10)
        .map((u) => u.email).filter(Boolean);
      if (treeEmails.length > 0 || role === "User Level 2") {
        scopeType = "vertical";
        detailLevel = "directs";
        scopeLabel = "Your Team";
      } else if (wantsTeamScope) {
        scopeType = "vertical";
        detailLevel = "directs";
        scopeLabel = "Your Team";
      } else {
        scopeType = "enterprise";
        detailLevel = "full";
        scopeLabel = "Enterprise";
      }
    }

    // ── Resolve scope + detail email sets ─────────────────────────────
    let scopeEmails = [];
    let detailEmails = [];

    if (scopeType === "vertical") {
      scopeEmails = treeEmails;
      const directs = deriveDirectReports(allUsers, currentUser.email);
      const directSet = new Set(directs.map((u) => u.email));
      detailEmails = [...directSet].filter((e) => scopeEmails.includes(e));
      // Fallback: if no directs resolved but tree has people, use first-level children
      if (detailEmails.length === 0 && scopeEmails.length > 0) {
        detailEmails = allUsers
          .filter((u) => u.manager_email === currentUser.email && scopeEmails.includes(u.email))
          .map((u) => u.email);
      }
    } else if (scopeType === "enterprise") {
      let enterpriseUsers;
      if (role === "Platform Admin") {
        enterpriseUsers = allUsers;
      } else if (role === "Partner Business Administrator") {
        enterpriseUsers = allUsers.filter((u) => pbaClientIds.includes(clientOf(u)));
      } else {
        enterpriseUsers = allUsers.filter((u) => clientOf(u) === clientId);
      }
      scopeEmails = enterpriseUsers.map((u) => u.email).filter(Boolean).filter((e) => e !== currentUser.email);
      if (detailLevel === "full") detailEmails = [...scopeEmails];
    } else if (scopeType === "portfolio") {
      const { managers } = await resolveHRBPManagerEmails(base44, currentUser.email);
      scopeEmails = managers.map((m) => m.email).filter(Boolean);
      detailEmails = [...scopeEmails];
    }

    const base = {
      scope_type: scopeType,
      detail_level: detailLevel,
      scope_label: scopeLabel,
      scope_size: scopeEmails.length,
      detail_size: detailEmails.length,
      leader_level: leaderLevel,
      members: [],
      aggregates: emptyAggregates(),
      at_risk: [],
      subtree_cards: [],
      hierarchy: [],
      team_pulse: null,
    };

    // ── Frontline ICs (non-user staff) reporting into someone in scope ──
    // Roster-only staff are aligned to a person, not to a record in the tree, so
    // they are read here — before the empty-scope return. Without this, a manager
    // whose team is entirely frontline (they never log in, so they never appear
    // in the reporting tree) would read as having no team at all.
    const frontlineStaffManagers = new Set(
      [...detailEmails, ...scopeEmails, currentUser.email].filter(Boolean)
    );
    let frontlineStaff: any[] = [];
    if (detailLevel !== "aggregated" && frontlineStaffManagers.size > 0) {
      const icFilter: any = { is_active: true };
      if (clientId) icFilter.client_id = clientId;
      const icRows = await base44.asServiceRole.entities.ICRoster.filter(
        icFilter, "-created_date", 500
      ).catch(() => []);
      // The read starts from the people who report into the scope, then keeps
      // pulling in anyone reporting to a roster person already included. A team
      // whose managers are themselves roster identities — supervisors under
      // managers under directors — would otherwise stop at the first layer and
      // hide every level beneath it.
      const reachableManagers = new Set(frontlineStaffManagers);
      const included: any[] = [];
      let grew = true;
      while (grew) {
        grew = false;
        for (const ic of icRows || []) {
          if (!ic.manager_email || included.includes(ic)) continue;
          if (!reachableManagers.has(ic.manager_email)) continue;
          included.push(ic);
          if (ic.email) reachableManagers.add(ic.email);
          grew = true;
        }
      }
      frontlineStaff = included
        .map((ic: any) => ({
          id: ic.id,
          name: ic.name || ic.full_name || ic.email,
          email: ic.email,
          job_title: ic.job_title || "",
          team: ic.team || ic.department || "",
          is_leader: !!ic.is_leader,
          manager_email: ic.manager_email,
          teams_connected: !!ic.teams_conversation_id,
          preferred_channel: ic.preferred_channel || "both",
          last_check_in_at: ic.last_check_in_at || null,
        }));
    }

    // ── Growth for roster-only frontline staff ──────────────────────────
    // Frontline staff have no account, so the scoped queries below never reach
    // them. Their development still exists — journeys, shelf progress and
    // assessments — so it is read here and attached to each roster member, and
    // the early return for a frontline-only manager carries it too.
    const frontlineEmails = frontlineStaff.map((f: any) => f.email).filter(Boolean);
    if (frontlineEmails.length > 0) {
      const flEmailIn = { $in: frontlineEmails };
      const [flJourneys, flProgress, flAssessments] = await Promise.all([
        base44.asServiceRole.entities.JourneyEnrollment.filter({ user_email: flEmailIn }, "-created_date", 500).catch(() => []),
        base44.asServiceRole.entities.LearnerProgress.filter({ user_email: flEmailIn }, "-created_date", 500).catch(() => []),
        base44.asServiceRole.entities.Assessment.filter({ email: flEmailIn }, "-submission_ts", 500).catch(() => []),
      ]);
      const flJourneyRows = inTenant(flJourneys);
      const flProgressRows = inTenant(flProgress);
      const flAssessmentRows = inTenant(flAssessments);
      frontlineStaff = frontlineStaff.map((person: any) => {
        const journeys = flJourneyRows.filter((j: any) => j.user_email === person.email);
        const progress = flProgressRows.filter((p: any) => p.user_email === person.email);
        const scored = flAssessmentRows
          .filter((a: any) => a.email === person.email && a.overall_pct != null)
          .sort((a: any, b: any) => new Date(b.submission_ts || 0).getTime() - new Date(a.submission_ts || 0).getTime());
        return {
          ...person,
          growth: {
            learning: {
              started: progress.length,
              completed: progress.filter((p: any) => p.status === "completed").length,
            },
            journeys: {
              enrolled: journeys.length,
              in_progress: journeys.filter((j: any) => j.status === "in_progress").length,
              completed: journeys.filter((j: any) => j.status === "completed").length,
            },
            assessment: scored[0]?.overall_pct ?? null,
            assessment_count: scored.length,
          },
        };
      });
    }

    // ── Roster leaders read as users ─────────────────────────────────────
    // A supervisor, manager, director or executive on the roster leads people,
    // so their card carries their own goals and check-ins the way a registered
    // person's does. Without this they would read as an IC with nothing on
    // record, which is not what a leader's work looks like.
    const leaderEmails = frontlineStaff
      .filter((f: any) => f.is_leader)
      .map((f: any) => f.email)
      .filter(Boolean);
    if (leaderEmails.length > 0) {
      const leaderIn = { $in: leaderEmails };
      const [leaderGoals, leaderCheckIns] = await Promise.all([
        base44.asServiceRole.entities.Goal.filter(
          { $or: [{ user_email: leaderIn }, { created_by: leaderIn }] }, "-created_date", 500
        ).catch(() => []),
        base44.asServiceRole.entities.DailyCheckIn.filter(
          { user_email: leaderIn }, "-check_in_date", 500
        ).catch(() => []),
      ]);
      const leaderGoalRows = inTenant(leaderGoals);
      const leaderCheckInRows = inTenant(leaderCheckIns);
      frontlineStaff = frontlineStaff.map((person: any) => {
        if (!person.is_leader) return person;
        const owned = leaderGoalRows.filter(
          (g: any) => (g.user_email || g.created_by) === person.email
        );
        const daily = leaderCheckInRows
          .filter((c: any) => c.user_email === person.email)
          .sort((a: any, b: any) =>
            String(b.check_in_date || "").localeCompare(String(a.check_in_date || ""))
          );
        return {
          ...person,
          last_check_in_at: daily[0]?.check_in_date || person.last_check_in_at || null,
          stats: {
            goals: {
              total: owned.length,
              completed: owned.filter((g: any) => g.status === "completed").length,
              in_progress: owned.filter(
                (g: any) => g.status === "active" || g.status === "in_progress"
              ).length,
              avg_progress: owned.length
                ? Math.round(
                    owned.reduce((sum: number, g: any) => sum + (g.progress || 0), 0) / owned.length
                  )
                : 0,
            },
            checkins: {
              submitted_count: daily.length,
              last_submitted: daily[0]?.check_in_date || null,
            },
          },
        };
      });
    }

    // A leader is not frontline: the separate frontline list is the people who
    // deliver the queue, so the leaders in the same roster are left out of it.
    const rosterFrontline = frontlineStaff.filter((f: any) => !f.is_leader);

    if (scopeEmails.length === 0) {
      // A manager whose whole team is roster-only. The frontline people are the
      // team, so they are drawn into the same reporting tree under the manager
      // rather than leaving the page with an empty roster and no cards at all.
      // The roster keeps its own reporting line: a supervisor sits under their
      // manager, who sits under their director, up to the person viewing. A flat
      // list under one name would hide the hierarchy the tenant built.
      const treeByEmail = new Map<string, any>();
      const frontlineTree = frontlineStaff.map((ic: any) => {
        const node: any = {
          email: ic.email,
          full_name: ic.name,
          current_role: ic.job_title || ic.team || "",
          parent_email: null,
          depth: 1,
          report_count: 0,
          is_root: false,
          // A leader is drawn the way a registered person is: no frontline
          // badge, and their own numbers beside their name.
          is_frontline: !ic.is_leader,
          at_risk: false,
          teams_connected: ic.teams_connected,
          last_check_in_at: ic.last_check_in_at,
          growth: ic.growth || null,
          goals: ic.stats?.goals || { total: 0, completed: 0, in_progress: 0, avg_progress: 0 },
          journeys: ic.growth?.journeys || { enrolled: 0, in_progress: 0, completed: 0 },
          assessments: {
            count: ic.growth?.assessment_count || 0,
            latest_overall_pct: ic.growth?.assessment ?? null,
          },
          checkins: ic.stats?.checkins || { submitted_count: 0, last_submitted: ic.last_check_in_at || null },
          learner_progress: {
            ...(ic.growth?.learning || { started: 0, completed: 0 }),
            in_progress: 0,
          },
          kpis: [],
        };
        if (ic.email) treeByEmail.set(ic.email, node);
        return node;
      });
      for (let i = 0; i < frontlineStaff.length; i++) {
        const ic = frontlineStaff[i];
        const node = frontlineTree[i];
        const parent = ic.manager_email && ic.manager_email !== ic.email
          ? treeByEmail.get(ic.manager_email)
          : null;
        if (parent) {
          node.parent_email = parent.email;
          parent.report_count = (parent.report_count || 0) + 1;
        } else {
          node.parent_email = currentUser.email;
        }
      }
      for (const node of frontlineTree) {
        let depth = 1;
        let cursor = node;
        const guard = new Set<string>();
        while (cursor?.parent_email && cursor.parent_email !== currentUser.email && !guard.has(cursor.email)) {
          guard.add(cursor.email);
          cursor = treeByEmail.get(cursor.parent_email);
          if (!cursor) break;
          depth += 1;
        }
        node.depth = depth;
      }
      const topLevelCount = frontlineTree.filter((n) => n.parent_email === currentUser.email).length;
      const emptyHierarchy = frontlineTree.length > 0
        ? [
            {
              email: currentUser.email,
              full_name: currentUser.full_name || currentUser.email,
              current_role: currentUser.current_role || currentUser.app_role || "",
              app_role: currentUser.app_role || "",
              parent_email: null,
              depth: 0,
              report_count: topLevelCount,
              is_root: true,
              is_frontline: false,
              at_risk: false,
              goals: { total: 0, completed: 0, in_progress: 0, avg_progress: 0 },
              journeys: { enrolled: 0, in_progress: 0, completed: 0 },
              assessments: { count: 0, latest_overall_pct: null },
              checkins: { submitted_count: 0 },
              learner_progress: { started: 0, completed: 0, in_progress: 0 },
              kpis: [],
            },
            ...frontlineTree,
          ]
        : [];
      const scoredFrontline = frontlineStaff
        .map((f: any) => f.growth?.assessment)
        .filter((v: any) => typeof v === "number");
      const emptyPulse = frontlineTree.length > 0
        ? await synthesizeTeamPulse(
            base44,
            {
              at_risk_count: 0,
              stalled_goals: 0,
              checkin_gap: frontlineTree.filter((f) => !f.last_check_in_at).length,
              avg_assessment_pct: scoredFrontline.length
                ? Math.round(scoredFrontline.reduce((a, b) => a + b, 0) / scoredFrontline.length)
                : null,
              subtree_cards: [],
            },
            clientId
          )
        : null;
      return Response.json({
        ...base,
        frontline_members: rosterFrontline,
        frontline_size: rosterFrontline.length,
        hierarchy: emptyHierarchy,
        team_pulse: emptyPulse,
      });
    }

    const emailIn = { $in: scopeEmails };

    // ── Fetch all scoped data in parallel ──────────────────────────────
    const [goalsRaw, journeysRaw, assessmentsRaw, checkinsRaw, learnerProgressRaw, kpisScoped] = await Promise.all([
      base44.asServiceRole.entities.Goal.filter({ created_by: emailIn }, "-created_date", 500),
      base44.asServiceRole.entities.JourneyEnrollment.filter({ user_email: emailIn }, "-created_date", 500),
      base44.asServiceRole.entities.Assessment.filter({ email: emailIn }, "-submission_ts", 500),
      base44.asServiceRole.entities.WeeklyCheckIn.filter({ employee_email: emailIn }, "-week_of", 500),
      base44.asServiceRole.entities.LearnerProgress.filter({ user_email: emailIn }, "-created_date", 500),
      role === "Platform Admin"
        ? base44.asServiceRole.entities.KPI.list(500).then((rows) => inTenant(rows))
        : role === "Partner Business Administrator"
          ? base44.asServiceRole.entities.KPI.filter({ client_id: { $in: pbaClientIds } }, "-created_date", 500)
          : base44.asServiceRole.entities.KPI.filter({ client_id: clientId }, "-created_date", 500),
    ]);

    // Every signal behind the card is tenant-scoped, so a tenant with no history
    // reads as a blank slate instead of inheriting another organisation's records.
    const goals = inTenant(goalsRaw);
    const journeys = inTenant(journeysRaw);
    const assessments = inTenant(assessmentsRaw);
    const checkins = inTenant(checkinsRaw);
    const learnerProgress = inTenant(learnerProgressRaw);
    const kpisRaw = kpisScoped;

    // ── Aggregates across the full scope ───────────────────────────────
    const totalGoals = goals.length;
    const goalsCompleted = goals.filter((g) => g.status === "completed").length;
    const goalsInProgress = goals.filter((g) => g.status === "active" || g.status === "in_progress").length;
    const scoredAssessments = assessments.filter((a) => a.overall_pct != null);
    const avgOverall = scoredAssessments.length > 0
      ? Math.round(scoredAssessments.reduce((s, a) => s + (a.overall_pct || 0), 0) / scoredAssessments.length)
      : 0;
    const assessmentCompletionRate = scopeEmails.length > 0
      ? Math.round((new Set(scoredAssessments.map((a) => a.email)).size / scopeEmails.length) * 100)
      : 0;
    const totalCheckins = checkins.length;
    const checkinParticipation = scopeEmails.length > 0
      ? Math.round((new Set(checkins.map((c) => c.employee_email)).size / scopeEmails.length) * 100)
      : 0;

    // KPI scoping: enterprise = all fetched; vertical/portfolio = owned-in-scope + shared org-wide
    let scopedKpis;
    if (scopeType === "enterprise") {
      scopedKpis = kpisRaw;
    } else {
      const scopeSet = new Set(scopeEmails);
      scopedKpis = kpisRaw.filter(
        (k) => (k.owner_email && scopeSet.has(k.owner_email)) || (k.visibility === "shared" && !k.owner_email)
      );
    }
    const rolledUpKpis = scopedKpis.map((k) => ({
      id: k.id,
      title: k.title,
      owner_email: k.owner_email || null,
      current_value: k.current_value,
      target_value: k.target_value,
      unit: k.unit,
      progress: k.progress,
      status: k.status,
      direction: k.direction,
      linked_goal_ids: k.linked_goal_ids || [],
      visibility: k.visibility,
    }));

    const aggregates = {
      goals: {
        total: totalGoals,
        completed: goalsCompleted,
        in_progress: goalsInProgress,
        completion_pct: totalGoals > 0 ? Math.round((goalsCompleted / totalGoals) * 100) : 0,
      },
      journeys: {
        enrolled: journeys.length,
        in_progress: journeys.filter((j) => j.status === "in_progress").length,
        completed: journeys.filter((j) => j.status === "completed").length,
      },
      assessments: { count: scoredAssessments.length, avg_overall_pct: avgOverall, completion_rate: assessmentCompletionRate },
      checkins: { total_submitted: totalCheckins, participation_pct: checkinParticipation },
      kpis: rolledUpKpis,
    };

    // ── Per-member detail (full / directs only — never for aggregated) ─
    let members = [];
    let atRisk = [];

    if (detailLevel !== "aggregated" && detailEmails.length > 0) {
      const detailSet = new Set(detailEmails);
      const detailUsers = allUsers.filter((u) => detailSet.has(u.email));

      members = detailUsers.map((m) => {
        const mGoals = goals.filter((g) => g.created_by === m.email);
        const mJourneys = journeys.filter((j) => j.user_email === m.email);
        const mAssessments = assessments
          .filter((a) => a.email === m.email)
          .sort((a, b) => new Date(b.submission_ts || 0) - new Date(a.submission_ts || 0));
        const mCheckins = checkins
          .filter((c) => c.employee_email === m.email)
          .sort((a, b) => new Date(b.week_of || 0) - new Date(a.week_of || 0));
        const mLp = learnerProgress.filter((l) => l.user_email === m.email);

        const gCompleted = mGoals.filter((g) => g.status === "completed").length;
        const gInProgress = mGoals.filter((g) => g.status === "active" || g.status === "in_progress").length;
        const avgProgress = mGoals.length > 0
          ? Math.round(mGoals.reduce((s, g) => s + (g.progress_percentage || g.progress || 0), 0) / mGoals.length)
          : 0;

        return {
          id: m.id,
          email: m.email,
          full_name: m.full_name,
          current_role: m.current_role,
          app_role: m.app_role,
          manager_email: m.manager_email,
          goals: { total: mGoals.length, completed: gCompleted, in_progress: gInProgress, avg_progress: avgProgress },
          journeys: {
            enrolled: mJourneys.length,
            in_progress: mJourneys.filter((j) => j.status === "in_progress").length,
            completed: mJourneys.filter((j) => j.status === "completed").length,
          },
          assessments: {
            count: mAssessments.length,
            latest_overall_pct: mAssessments[0]?.overall_pct ?? null,
            latest_date: mAssessments[0]?.submission_ts ?? null,
            latest_band: mAssessments[0]?.band_overall ?? null,
          },
          checkins: { submitted_count: mCheckins.length, last_submitted: mCheckins[0]?.week_of ?? null },
          learner_progress: {
            started: mLp.length,
            completed: mLp.filter((l) => l.status === "completed").length,
            in_progress: mLp.filter((l) => l.status === "in_progress").length,
          },
          kpis: scopedKpis.filter((k) => k.owner_email === m.email).map((k) => ({
            id: k.id,
            title: k.title,
            current_value: k.current_value,
            target_value: k.target_value,
            unit: k.unit,
            progress: k.progress,
            direction: k.direction,
            status: k.status,
          })),
        };
      });

      atRisk = members
        .map((m) => {
          const reasons = [];
          if (m.assessments.count === 0) reasons.push("No assessment on file");
          if (m.assessments.latest_overall_pct != null && m.assessments.latest_overall_pct < 60) reasons.push("Low assessment score");
          if (m.goals.total === 0) reasons.push("No active goals");
          if (m.checkins.submitted_count === 0) reasons.push("No recent check-ins");
          return reasons.length > 0 ? { email: m.email, full_name: m.full_name, reasons } : null;
        })
        .filter(Boolean);
    }

    // ── Subtree cards (Level 3+ — each direct report leads a sub-team) ──
    let subtreeCards = [];
    if (leaderLevel >= 3 && scopeType === "vertical") {
      const directs = deriveDirectReports(allUsers, currentUser.email);
      if (directs.length > 0) {
        subtreeCards = buildSubtreeCards(allUsers, directs, goals, journeys, assessments, checkins, scopedKpis);
      }
    }

    // ── Hierarchy (org chart across the full scope) ─────────────────────
    // One flat node list carrying parent_email and depth, so the team card can
    // draw the reporting structure instead of only listing direct reports.
    // Aggregated-only scopes get no nodes: individual names are withheld there.
    let hierarchy: any[] = [];
    if (detailLevel !== "aggregated") {
      const rootEmail = currentUser.email;
      const scopedUsers = allUsers.filter(
        (u) => u.email && (scopeEmails.includes(u.email) || (scopeType === "vertical" && u.email === rootEmail))
      );
      const byEmail = new Map(scopedUsers.map((u) => [u.email, u]));
      const parentOf = new Map<string, string | null>();
      for (const u of scopedUsers) {
        const parent = u.email === rootEmail
          ? null
          : u.manager_email && byEmail.has(u.manager_email) && u.manager_email !== u.email
            ? u.manager_email
            : null;
        parentOf.set(u.email, parent);
      }
      const childrenOf = new Map<string, any[]>();
      for (const [email, parent] of parentOf) {
        if (!parent) continue;
        if (!childrenOf.has(parent)) childrenOf.set(parent, []);
        childrenOf.get(parent).push(byEmail.get(email));
      }
      // Per-person signals already fetched for the scope, indexed once so every
      // node in the chart can be opened and read without another round trip.
      const assessmentByEmail = new Map<string, number>();
      for (const a of assessments) {
        if (a.overall_pct == null || !a.email) continue;
        if (!assessmentByEmail.has(a.email)) assessmentByEmail.set(a.email, a.overall_pct);
      }
      const checkinsByEmail = new Map<string, number>();
      const lastCheckinByEmail = new Map<string, string>();
      for (const c of checkins) {
        if (!c.employee_email) continue;
        checkinsByEmail.set(c.employee_email, (checkinsByEmail.get(c.employee_email) || 0) + 1);
        const week = c.week_of ? String(c.week_of).slice(0, 10) : null;
        if (week && week > (lastCheckinByEmail.get(c.employee_email) || "")) {
          lastCheckinByEmail.set(c.employee_email, week);
        }
      }
      // The chart carries the same per-person signals the flat roster rows read,
      // so opening anyone in the tree shows their detail without another request.
      const goalsDetailByEmail = new Map<string, { total: number; completed: number; in_progress: number; avg_progress: number }>();
      for (const g of goals) {
        if (!g.created_by) continue;
        const cur = goalsDetailByEmail.get(g.created_by) || { total: 0, completed: 0, in_progress: 0, avg_progress: 0 };
        cur.total += 1;
        cur.avg_progress += (g.progress_percentage || g.progress || 0);
        if (g.status === "completed") cur.completed += 1;
        if (g.status === "active" || g.status === "in_progress") cur.in_progress += 1;
        goalsDetailByEmail.set(g.created_by, cur);
      }
      const journeysByEmail = new Map<string, { enrolled: number; in_progress: number; completed: number }>();
      for (const j of journeys) {
        if (!j.user_email) continue;
        const cur = journeysByEmail.get(j.user_email) || { enrolled: 0, in_progress: 0, completed: 0 };
        cur.enrolled += 1;
        if (j.status === "in_progress") cur.in_progress += 1;
        if (j.status === "completed") cur.completed += 1;
        journeysByEmail.set(j.user_email, cur);
      }
      const assessmentCountByEmail = new Map<string, number>();
      for (const a of assessments) {
        if (!a.email) continue;
        assessmentCountByEmail.set(a.email, (assessmentCountByEmail.get(a.email) || 0) + 1);
      }
      const lpByEmail = new Map<string, { started: number; completed: number }>();
      for (const l of learnerProgress) {
        if (!l.user_email) continue;
        const cur = lpByEmail.get(l.user_email) || { started: 0, completed: 0 };
        cur.started += 1;
        if (l.status === "completed") cur.completed += 1;
        lpByEmail.set(l.user_email, cur);
      }

      const atRiskSet = new Set(atRisk.map((r) => r.email));
      const seen = new Set<string>();
      let frontier = scopedUsers
        .filter((u) => !parentOf.get(u.email))
        .map((u) => ({ user: u, depth: 0 }));
      while (frontier.length > 0 && hierarchy.length < 400) {
        const next: any[] = [];
        for (const { user: u, depth } of frontier) {
          if (!u?.email || seen.has(u.email)) continue;
          seen.add(u.email);
          const kids = childrenOf.get(u.email) || [];
          const gDetail = goalsDetailByEmail.get(u.email) || { total: 0, completed: 0, in_progress: 0, avg_progress: 0 };
          hierarchy.push({
            email: u.email,
            full_name: u.full_name || u.email,
            current_role: u.current_role || u.app_role || "",
            app_role: u.app_role || "",
            parent_email: parentOf.get(u.email) || null,
            depth,
            report_count: kids.length,
            is_root: depth === 0,
            is_frontline: false,
            at_risk: atRiskSet.has(u.email),
            goals: {
              total: gDetail.total,
              completed: gDetail.completed,
              in_progress: gDetail.in_progress,
              avg_progress: gDetail.total > 0 ? Math.round(gDetail.avg_progress / gDetail.total) : 0,
            },
            journeys: journeysByEmail.get(u.email) || { enrolled: 0, in_progress: 0, completed: 0 },
            assessments: {
              count: assessmentCountByEmail.get(u.email) || 0,
              latest_overall_pct: assessmentByEmail.get(u.email) ?? null,
            },
            checkins: {
              submitted_count: checkinsByEmail.get(u.email) || 0,
              last_submitted: lastCheckinByEmail.get(u.email) || null,
            },
            learner_progress: { ...(lpByEmail.get(u.email) || { started: 0, completed: 0 }), in_progress: 0 },
            kpis: scopedKpis.filter((k) => k.owner_email === u.email).map((k) => ({
              id: k.id,
              title: k.title,
              current_value: k.current_value,
              target_value: k.target_value,
              unit: k.unit,
              progress: k.progress,
              direction: k.direction,
              status: k.status,
            })),
          });
          if (depth < 8) {
            for (const k of kids) next.push({ user: k, depth: depth + 1 });
          }
        }
        frontier = next;
      }
    }

    // ── Frontline staff join the same tree ──────────────────────────────
    // Roster-only staff are part of the reporting line even though they never
    // log in, so they sit under the manager they are aligned to rather than in a
    // separate list beside the chart. They were read above, before the
    // empty-scope return.
    if (hierarchy.length > 0 && frontlineStaff.length > 0) {
      const nodeByEmail = new Map<string, any>(hierarchy.map((n) => [n.email, n]));
      const rootNode = hierarchy.find((n) => n.is_root) || hierarchy[0];

      // Every roster person becomes a node first, so a supervisor's own manager
      // is already in the chart when the supervisor is placed. Placing them in a
      // single pass would hang each level off the person at the top and flatten
      // the reporting line the tenant took care to set up.
      const added: { node: any; managerEmail: string | null }[] = [];
      for (const ic of frontlineStaff) {
        if (!ic.email || nodeByEmail.has(ic.email)) continue;
        const node = {
          email: ic.email,
          full_name: ic.name,
          current_role: ic.job_title || ic.team || "",
          parent_email: null,
          depth: 0,
          report_count: 0,
          is_root: false,
          is_frontline: !ic.is_leader,
          at_risk: false,
          teams_connected: ic.teams_connected,
          last_check_in_at: ic.last_check_in_at,
          growth: ic.growth || null,
          goals: ic.stats?.goals || { total: 0, completed: 0, in_progress: 0, avg_progress: 0 },
          journeys: ic.growth?.journeys || { enrolled: 0, in_progress: 0, completed: 0 },
          assessments: {
            count: ic.growth?.assessment_count || 0,
            latest_overall_pct: ic.growth?.assessment ?? null,
          },
          checkins: ic.stats?.checkins || { submitted_count: 0, last_submitted: ic.last_check_in_at || null },
          learner_progress: {
            ...(ic.growth?.learning || { started: 0, completed: 0 }),
            in_progress: 0,
          },
          kpis: [],
        };
        hierarchy.push(node);
        nodeByEmail.set(ic.email, node);
        added.push({ node, managerEmail: ic.manager_email || null });
      }

      // Then each person is hung under the manager they name, and their depth is
      // read back from that chain, so the chart nests at every level.
      for (const { node, managerEmail } of added) {
        const parentNode = (managerEmail && nodeByEmail.get(managerEmail)) || rootNode;
        if (!parentNode || parentNode.email === node.email) continue;
        node.parent_email = parentNode.email;
        parentNode.report_count = (parentNode.report_count || 0) + 1;
      }
      for (const { node } of added) {
        let depth = 0;
        let cursor = node;
        const guard = new Set<string>();
        while (cursor?.parent_email && !guard.has(cursor.email)) {
          guard.add(cursor.email);
          cursor = nodeByEmail.get(cursor.parent_email);
          if (!cursor) break;
          depth += 1;
        }
        node.depth = depth;
      }
    }

    // ── Team Pulse synthesis (structured signals → natural-language read) ──
    const pulseSignals = {
      at_risk_count: atRisk.length,
      stalled_goals: goals.filter((g) => g.status === "active" || g.status === "in_progress").length - goals.filter((g) => (g.status === "active" || g.status === "in_progress") && (g.progress_percentage || g.progress || 0) > 0).length,
      checkin_gap: scopeEmails.length - new Set(checkins.map((c) => c.employee_email)).size,
      avg_assessment_pct: avgOverall || null,
      subtree_cards: subtreeCards,
    };
    const teamPulse = await synthesizeTeamPulse(base44, pulseSignals, clientId);

    return Response.json({
      ...base,
      members,
      frontline_members: rosterFrontline,
      frontline_size: rosterFrontline.length,
      aggregates,
      at_risk: atRisk,
      subtree_cards: subtreeCards,
      hierarchy,
      team_pulse: teamPulse,
    });
  } catch (error) {
    console.error("getTeamRollup error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
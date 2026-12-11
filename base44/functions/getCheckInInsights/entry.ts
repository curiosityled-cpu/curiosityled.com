/**
 * getCheckInInsights — question-aware check-in insights with history.
 *
 * Returns per-question aggregates (measures + custom questions) derived from
 * real DailyCheckIn records, so insights track the actual questions asked.
 * The question catalog includes ALL questions ever configured for the tenant
 * (active + inactive), plus any orphan keys found in the data — so users can
 * filter by and report on past questions even after they change.
 *
 * Scopes:
 *   "team" — caller's full reporting tree (a leader's vertical), manager view
 *   "org"  — all users in the tenant (privacy-safe, min group 5)
 *
 * Drill-down:
 *   leader_email anchors the scope to one leader inside the allowed set — the
 *   caller's vertical (team scope) or a tenant member (org scope). A leader
 *   outside that set is rejected, so drill-down can never widen visibility.
 *
 * Export:
 *   include_raw + selected_keys return one row per check-in session in range
 *   (the raw data behind the aggregates) for CSV/PDF export.
 *
 * DailyCheckIn RLS is owner-only, so this runs as the service role.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { resolveActiveClient, tenantBlockedResponse } from "../../shared/tenantContext.ts";
import {
  getPreset,
  DEFAULT_PRESET_ID,
  getEnabledMeasureKeys,
  customQuestionsEnabled,
} from "../../shared/checkInPresets.ts";
import { createReportingTree, rosterAsTreeUsers, normalizeEmail } from "../../shared/checkInScope.ts";
import { resolveDateRange, recordInRange } from "../../shared/checkInRange.ts";
import {
  loadTaxonomy,
  resolveRoleProfile,
  questionAudienceLabel,
  snapshotAudienceLabel,
} from "../../shared/roleTargeting.ts";

const MAX_LEADERS = 200;
const MAX_SESSION_ROWS = 4000;
const MAX_SELECTED_KEYS = 20;

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Organisational scope returns every colleague's check-ins, so it is limited
    // to the roles that already see org-wide data (the Insights page's own org
    // audience) — never to any employee who calls the function directly.
    const callerRole = String(user.app_role || user.data?.app_role || user.role || "");
    const ORG_VIEWER_ROLES = [
      "admin",
      "Platform Admin",
      "Super Administrator",
      "Partner Business Administrator",
      "Admin Level 1",
      "Admin Level 2",
      "HRBP",
      "Analyst",
      "Executive",
    ];

    const body = await req.json().catch(() => ({}));
    const scope: string = body.scope === "org" ? "org" : "team";
    // Individual check-in answers are owner-only data. They may only leave the
    // server for the caller's own reporting line (team scope) or the platform
    // operator — organisational scope stays aggregate-only, exactly as its
    // minimum-group floor already promises. Without this, the raw export would
    // hand HR-adjacent roles every employee's identified answers and defeat the
    // anonymity control the aggregate view enforces.
    const canExportIndividualRows = scope === "team" || callerRole === "Platform Admin";
    // How much of the caller's own line the view covers:
    //   "self"     — only their own check-ins
    //   "direct"   — their own plus their direct reports
    //   "vertical" — everything they can already see (default, unchanged)
    const includeReports: string =
      body.include_reports === "self" || body.include_reports === "direct"
        ? body.include_reports
        : "vertical";
    const anchorEmail: string = String(body.leader_email || "").trim().toLowerCase();
    const includeRaw: boolean = body.include_raw === true;
    const selectedKeys: string[] = Array.isArray(body.selected_keys)
      ? body.selected_keys.filter((k: any) => typeof k === "string").slice(0, MAX_SELECTED_KEYS)
      : [];

    // Role-audience filter: narrow the whole view to one group so results can be
    // compared across titles, tiers, and tracks. Matched against the role profile
    // snapshot stored with each check-in, so it stays meaningful historically.
    const audienceFilter = {
      title: String(body.audience_title || "").trim(),
      tier: String(body.audience_tier || "").trim(),
      track: String(body.audience_track || "").trim(),
    };
    const hasAudienceFilter = !!(audienceFilter.title || audienceFilter.tier || audienceFilter.track);

    const svc = base44.asServiceRole;
    const userEmail = user.email;
    // The tenant is resolved on the server (selected client, else home client),
    // never read from a membership field that can drift.
    // The tenant follows the caller's active selection (validated on the server
    // against what they may act on), so a leader looking at one organisation is
    // never shown another organisation's check-ins.
    const tenant = await resolveActiveClient(base44, user, body.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);
    const clientId = tenant.client_id || "";

    // The organisation's check-in settings decide which questions exist at all:
    // the measures it has switched on, and whether its custom questions are
    // included. Insights only offer what staff are actually asked.
    const clientRow: any = clientId
      ? await svc.entities.Client.get(clientId).catch(() => null)
      : null;
    const checkInConfig = clientRow?.settings?.check_in_config || {};
    const enabledMeasureKeys = getEnabledMeasureKeys(checkInConfig);
    const includeCustomQuestions = customQuestionsEnabled(checkInConfig);

    // Security: the reporting tree is built with the service role, so it must stay
    // inside the caller's resolved organisation — a manager_email pointing at
    // another tenant would otherwise pull that tenant's check-ins into this
    // response. With no resolved organisation, only the caller's own record is used.
    const isPlatformCaller = tenant.is_platform === true;
    const rawUsers: any = await svc.entities.User.list(null, 2000).catch(() => []);
    const allUsers = (Array.isArray(rawUsers) ? rawUsers : rawUsers?.items || []).filter((u: any) => {
      if (isPlatformCaller) return true;
      if (!clientId) return normalizeEmail(u.email) === normalizeEmail(userEmail);
      return (u.client_id ?? u?.data?.client_id ?? null) === clientId;
    });

    // Frontline Staff never sign in: they live on the tenant's ICRoster, and the
    // manager recorded there is what places their check-ins in that manager's
    // team scope. Without this, a manager's own staff were invisible to them.
    const rosterRaw: any = clientId
      ? await svc.entities.ICRoster.filter({ client_id: clientId }, null, 2000).catch(() => [])
      : [];
    const roster = Array.isArray(rosterRaw) ? rosterRaw : rosterRaw?.items || [];
    const treeUsers = [...(allUsers || []), ...rosterAsTreeUsers(roster, clientId, allUsers || [])];

    const nameByEmail = new Map<string, string>();
    for (const u of treeUsers) {
      if (u?.email) nameByEmail.set(u.email.toLowerCase(), u?.data?.display_name || u?.full_name || u.email);
    }
    const nameOf = (email: string) => nameByEmail.get((email || "").toLowerCase()) || email;

    // ── Reporting tree (shared helpers, also used by getPersonCheckIns) ──
    const tree = createReportingTree(treeUsers, nameOf);
    const subtreeOf = tree.resolveSubtree;
    const leaderEntry = (email: string) => tree.leaderEntry(email, userEmail);
    const directReportCount = (email: string) => tree.directReports(email).length;

    // ── Resolve users in scope (optionally anchored to one leader) ──
    let emailsInScope: string[] = [];
    let teamMembers: { email: string; name: string }[] = [];
    let leaders: any[] = [];
    let viewingLeader: any = null;

    const dedupe = (emails: string[]) => {
      const map = new Map<string, string>();
      for (const e of emails) {
        if (!e) continue;
        const key = e.toLowerCase();
        if (!map.has(key)) map.set(key, e);
      }
      return [...map.values()];
    };

    if (scope === "org") {
      if (!ORG_VIEWER_ROLES.includes(callerRole)) {
        return Response.json(
          { error: "Forbidden — organisational check-in insights are limited to administrators, HR and executives" },
          { status: 403 }
        );
      }
      if (!clientId) {
        return Response.json({ error: "No client linked to your account" }, { status: 403 });
      }
      const orgUsers = treeUsers.filter(
        (u) => (u?.data?.client_id || u?.client_id) === clientId && u.email
      );
      const orgEmails = orgUsers.map((u) => u.email);
      const orgSet = new Set(orgEmails.map((e) => e.toLowerCase()));

      if (anchorEmail) {
        if (!orgSet.has(anchorEmail)) {
          return Response.json({ error: "Leader is outside your organisation" }, { status: 403 });
        }
        const sub = subtreeOf(anchorEmail);
        emailsInScope = dedupe([anchorEmail, ...sub.map((m) => m.email)]);
        teamMembers = [{ email: anchorEmail, name: nameOf(anchorEmail) }, ...sub];
        viewingLeader = leaderEntry(anchorEmail);
      } else if (includeReports !== "vertical") {
        // The viewer chose to look at their own line only: either their own
        // check-ins, or their own plus their direct reports.
        const reports = includeReports === "direct" ? tree.directReports(userEmail) : [];
        emailsInScope = dedupe([userEmail, ...reports.map((m) => m.email)]);
        teamMembers = [{ email: userEmail, name: nameOf(userEmail) }, ...reports];
        viewingLeader = leaderEntry(userEmail);
      } else {
        emailsInScope = dedupe(orgEmails);
        teamMembers = orgUsers.map((u) => ({ email: u.email, name: nameOf(u.email) }));
      }

      // A viewer looking only at their own line cannot drill into other people,
      // so the leader list is offered only for the full organisational view.
      leaders = anchorEmail || includeReports !== "vertical"
        ? []
        : orgEmails
            .filter((e) => directReportCount(e) > 0)
            .map((e) => leaderEntry(e))
            .sort((a, b) => b.subtree_size - a.subtree_size || a.name.localeCompare(b.name))
            .slice(0, MAX_LEADERS);

      const MIN_GROUP = 5;
      // The floor protects other people's anonymity. It applies to every
      // organisational group that includes someone besides the viewer — a
      // leader drill-down and a direct-report view are no exception — and it
      // does not apply to a viewer looking at nobody but themselves.
      const includesOthers = emailsInScope.some(
        (e) => normalizeEmail(e) !== normalizeEmail(userEmail)
      );
      if (includesOthers && emailsInScope.length < MIN_GROUP) {
        return Response.json({
          suppressed: true,
          reason: `Organisational insights require at least ${MIN_GROUP} managers to prevent identification.`,
          minimum_required: MIN_GROUP,
          total_managers: emailsInScope.length,
          question_catalog: [],
          insights_by_key: {},
          date_range: null,
          team_members: [],
          leaders: [],
          viewing_leader: viewingLeader,
          sessions: [],
          scope,
        });
      }
    } else {
      // Team scope: caller's full reporting tree (their vertical), derived from the
      // server-side manager relationship — never from a self-editable profile list.
      const ownTree = subtreeOf(userEmail);
      const ownEmails = dedupe([userEmail, ...ownTree.map((m) => m.email)]);
      const ownSet = new Set(ownEmails.map((e) => e.toLowerCase()));

      if (anchorEmail) {
        if (!ownSet.has(anchorEmail)) {
          return Response.json({ error: "Leader is outside your reporting tree" }, { status: 403 });
        }
        const sub = subtreeOf(anchorEmail);
        emailsInScope = dedupe([anchorEmail, ...sub.map((m) => m.email)]);
        teamMembers = [{ email: anchorEmail, name: nameOf(anchorEmail) }, ...sub];
        viewingLeader = leaderEntry(anchorEmail);
      } else if (includeReports !== "vertical") {
        // Own line only — their own check-ins, or their own plus direct reports.
        const reports = includeReports === "direct" ? tree.directReports(userEmail) : [];
        emailsInScope = dedupe([userEmail, ...reports.map((m) => m.email)]);
        teamMembers = [{ email: userEmail, name: nameOf(userEmail) }, ...reports];
        viewingLeader = leaderEntry(userEmail);
      } else {
        emailsInScope = ownEmails;
        teamMembers = [{ email: userEmail, name: nameOf(userEmail) }, ...ownTree];
        viewingLeader = leaderEntry(userEmail);
      }

      leaders = anchorEmail || includeReports !== "vertical"
        ? []
        : ownEmails
            .filter((e) => directReportCount(e) > 0)
            .map((e) => leaderEntry(e))
            .sort((a, b) => b.subtree_size - a.subtree_size || a.name.localeCompare(b.name));
    }

    if (emailsInScope.length === 0) {
      return Response.json({
        question_catalog: [],
        insights_by_key: {},
        date_range: null,
        team_members: [],
        leaders,
        viewing_leader: viewingLeader,
        sessions: [],
        scope,
        suppressed: false,
      });
    }

    // ── Fetch DailyCheckIn records (batched) ──────────────────────
    const range = resolveDateRange(body);

    const fetchOne = async (em: string) => {
      const rows = await svc.entities.DailyCheckIn.filter(
        { user_email: em },
        "-check_in_date",
        200
      ).catch(() => []);
      const arr = Array.isArray(rows) ? rows : rows?.items || [];
      return (arr || []).filter((r) => recordInRange(r, range));
    };

    const allCheckIns: any[] = [];
    const batchSize = 6;
    for (let i = 0; i < emailsInScope.length; i += batchSize) {
      const batch = emailsInScope.slice(i, i + batchSize);
      const settled = await Promise.allSettled(batch.map(fetchOne));
      for (const s of settled) {
        if (s.status === "fulfilled") allCheckIns.push(...s.value);
      }
    }

    // ── Fetch CheckInCustomQuestion definitions (active + inactive) ──
    let customQs: any[] = [];
    if (clientId && includeCustomQuestions) {
      try {
        const [activeRes, inactiveRes] = await Promise.all([
          svc.entities.CheckInCustomQuestion.filter(
            { client_id: clientId, is_active: true },
            { sort: "display_order", limit: 200 }
          ).catch(() => ({ items: [] })),
          svc.entities.CheckInCustomQuestion.filter(
            { client_id: clientId, is_active: false },
            { sort: "-created_date", limit: 200 }
          ).catch(() => ({ items: [] })),
        ]);
        const active = (activeRes?.items || activeRes || []) as any[];
        const inactive = (inactiveRes?.items || inactiveRes || []) as any[];
        customQs = [...active, ...inactive];
      } catch (e) {
        console.warn("[getCheckInInsights] custom questions fetch failed:", e.message);
      }
    }

    // ── Role taxonomy, for question audience labels ──────────────
    const taxonomy = await loadTaxonomy(svc, clientId);

    // A check-in captured on the check-in screen is written straight to its
    // record, so it carries no audience snapshot. Without one the audience
    // picker would be empty and any filter would drop the record entirely, so
    // the person's profile is resolved here, at read time, from the same role
    // data the check-in's own questions were resolved against.
    const usersByEmail = new Map<string, any>();
    for (const u of (Array.isArray(rawUsers) ? rawUsers : rawUsers?.items || [])) {
      const key = normalizeEmail(u?.email);
      if (key) usersByEmail.set(key, u);
    }
    for (const r of allCheckIns) {
      if (r.audience_snapshot) continue;
      const person = usersByEmail.get(normalizeEmail(r.user_email));
      if (!person) continue;
      const profile = resolveRoleProfile(person, taxonomy);
      if (!profile.job_title && !profile.tier_id && !profile.track_id) continue;
      r.audience_snapshot = {
        job_title: profile.job_title,
        tier_id: profile.tier_id,
        tier_label: profile.tier_label,
        track_id: profile.track_id,
        track_label: profile.track_label,
        source: "resolved_at_read",
      };
    }

    // Audience facets come from the unfiltered set, so the picker always offers
    // every group present in the period. Applying a filter then narrows the same
    // array in place, which keeps every aggregate below group-scoped.
    const audienceFacets = buildAudienceFacets(allCheckIns);
    const audienceCoverage = {
      with_profile: allCheckIns.filter((r) => r.audience_snapshot).length,
      without_profile: allCheckIns.filter((r) => !r.audience_snapshot).length,
    };
    if (hasAudienceFilter) {
      const kept = allCheckIns.filter((r) => snapshotMatchesFilter(r.audience_snapshot, audienceFilter));
      allCheckIns.length = 0;
      allCheckIns.push(...kept);
    }

    // ── Build question catalog ───────────────────────────────────
    const preset = getPreset(user?.data?.check_in_preset || DEFAULT_PRESET_ID);
    const measures = preset.measures.filter((m: any) =>
      enabledMeasureKeys.includes(m.key)
    );
    const catalog: any[] = [];
    const knownKeys = new Set<string>();

    // Standard measures
    for (const m of measures) {
      const scoreKey = `${m.key}_score`;
      const records = allCheckIns.filter((r) => r[scoreKey] != null);
      const dates = records.map((r) => r.check_in_date).filter(Boolean).sort();
      catalog.push({
        key: m.key,
        label: m.label,
        emoji: m.emoji,
        description: m.desc,
        type: "measure",
        is_active: true,
        response_type: "scale_1_5",
        unit_label: null,
        anchored_choices_options: null,
        is_ic_fixed: false,
        is_ai_generated: false,
        audience: "Everyone in the organisation",
        target_role: "",
        first_seen_date: dates[0] || null,
        last_seen_date: dates[dates.length - 1] || null,
        response_count: records.length,
      });
      knownKeys.add(m.key);
    }

    // Custom questions (from definitions)
    const seenQKeys = new Set<string>();
    for (const q of customQs) {
      if (!q.question_key || seenQKeys.has(q.question_key)) continue;
      seenQKeys.add(q.question_key);
      knownKeys.add(q.question_key);
      const records = allCheckIns.filter(
        (r) => r.custom_answers && r.custom_answers[q.question_key] != null && r.custom_answers[q.question_key] !== ""
      );
      const dates = records.map((r) => r.check_in_date).filter(Boolean).sort();
      catalog.push({
        key: q.question_key,
        label: q.title,
        emoji: null,
        description: q.is_ai_generated ? `AI-generated from: ${q.ai_topic || ""}` : "",
        type: "custom",
        is_active: q.is_active,
        response_type: q.response_type,
        unit_label: q.unit_label || null,
        anchored_choices_options: q.anchored_choices_options || [],
        is_ic_fixed: q.is_ic_fixed || false,
        is_ai_generated: q.is_ai_generated || false,
        audience: questionAudienceLabel(q, taxonomy),
        target_role: q.target_role || "",
        first_seen_date: dates[0] || null,
        last_seen_date: dates[dates.length - 1] || null,
        response_count: records.length,
      });
    }

    // Orphan keys found in data but not in definitions
    for (const r of includeCustomQuestions ? allCheckIns : []) {
      if (!r.custom_answers) continue;
      for (const k of Object.keys(r.custom_answers)) {
        if (knownKeys.has(k) || seenQKeys.has(k)) continue;
        seenQKeys.add(k);
        const records = allCheckIns.filter(
          (r2) => r2.custom_answers && r2.custom_answers[k] != null && r2.custom_answers[k] !== ""
        );
        const dates = records.map((r2) => r2.check_in_date).filter(Boolean).sort();
        // Detect response type from values
        const vals = records.map((r2) => r2.custom_answers[k]).filter((v) => v != null);
        const detectedType = detectResponseType(vals);
        catalog.push({
          key: k,
          label: k.replace(/_/g, " "),
          emoji: null,
          description: "Historical question (definition no longer active)",
          type: "custom",
          is_active: false,
          response_type: detectedType,
          unit_label: null,
          anchored_choices_options: [],
          is_ic_fixed: false,
          is_ai_generated: false,
          audience: "Historical question",
          target_role: "",
          first_seen_date: dates[0] || null,
          last_seen_date: dates[dates.length - 1] || null,
          response_count: records.length,
        });
      }
    }

    // ── Compute insights per question ────────────────────────────
    const insightsByKey: Record<string, any> = {};

    for (const entry of catalog) {
      if (entry.type === "measure") {
        const scoreKey = `${entry.key}_score`;
        const records = allCheckIns.filter((r) => r[scoreKey] != null);
        insightsByKey[entry.key] = computeScaleInsights(records, scoreKey);
      } else {
        const records = allCheckIns.filter(
          (r) => r.custom_answers && r.custom_answers[entry.key] != null && r.custom_answers[entry.key] !== ""
        );
        insightsByKey[entry.key] = computeCustomInsights(records, entry.key, entry.response_type, entry.anchored_choices_options);
      }
    }

    // Verbatim answers are personal. They are returned only to a viewer who may
    // export individual rows (their own reporting line, or a platform operator),
    // never in the aggregate organisational view.
    if (!canExportIndividualRows) {
      for (const value of Object.values(insightsByKey)) {
        if (value && typeof value === "object") delete (value as any).recent_answers;
      }
    }

    // ── Date range ───────────────────────────────────────────────
    const allDates = allCheckIns.map((r) => r.check_in_date).filter(Boolean).sort();
    const dateRange = {
      earliest: allDates[0] || null,
      latest: allDates[allDates.length - 1] || null,
      total_checkins: allCheckIns.length,
      unique_respondents: new Set(allCheckIns.map((r) => r.user_email)).size,
    };

    // ── Raw session rows (export only) ───────────────────────────
    let sessions: any[] = [];
    if (includeRaw && selectedKeys.length > 0 && canExportIndividualRows) {
      const keySource = new Map<string, string>();
      for (const entry of catalog) keySource.set(entry.key, entry.type);

      const sorted = allCheckIns
        .slice()
        .sort((a, b) => String(a.check_in_date || "").localeCompare(String(b.check_in_date || "")));
      const recent = sorted.slice(-MAX_SESSION_ROWS);

      sessions = recent.map((r) => {
        const answers: Record<string, any> = {};
        for (const k of selectedKeys) {
          const v = keySource.get(k) === "measure"
            ? r[`${k}_score`]
            : (r.custom_answers ? r.custom_answers[k] : undefined);
          answers[k] = v == null ? "" : v;
        }
        return {
          date: r.check_in_date || "",
          session: r.check_in_type || "",
          email: r.user_email || "",
          name: nameOf(r.user_email || ""),
          audience: snapshotAudienceLabel(r.audience_snapshot),
          answers,
        };
      });
    }

    return Response.json({
      question_catalog: catalog,
      insights_by_key: insightsByKey,
      date_range: dateRange,
      team_members: teamMembers,
      leaders,
      viewing_leader: viewingLeader,
      sessions,
      individual_rows_allowed: canExportIndividualRows,
      scope,
      suppressed: false,
      days: range.days,
      audience_facets: audienceFacets,
      audience_coverage: audienceCoverage,
      audience_filter: hasAudienceFilter ? audienceFilter : null,
    });
  } catch (error) {
    console.error("[getCheckInInsights] error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// ── Helpers ──────────────────────────────────────────────────────

/** Distinct audience values present in the period, for the filter picker. */
function buildAudienceFacets(records: any[]) {
  const titles = new Map<string, number>();
  const tiers = new Map<string, number>();
  const tracks = new Map<string, number>();
  for (const r of records) {
    const snap = r.audience_snapshot;
    if (!snap) continue;
    if (snap.job_title) titles.set(snap.job_title, (titles.get(snap.job_title) || 0) + 1);
    if (snap.tier_label) tiers.set(snap.tier_label, (tiers.get(snap.tier_label) || 0) + 1);
    if (snap.track_label) tracks.set(snap.track_label, (tracks.get(snap.track_label) || 0) + 1);
  }
  const toList = (map: Map<string, number>) =>
    [...map.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return { titles: toList(titles), tiers: toList(tiers), tracks: toList(tracks) };
}

/** A check-in belongs to the filtered group when every chosen facet matches. */
function snapshotMatchesFilter(snapshot: any, filter: { title: string; tier: string; track: string }) {
  if (!snapshot) return false;
  if (filter.title && String(snapshot.job_title || "") !== filter.title) return false;
  if (filter.tier && String(snapshot.tier_label || "") !== filter.tier) return false;
  if (filter.track && String(snapshot.track_label || "") !== filter.track) return false;
  return true;
}

function detectResponseType(values: any[]): string {
  if (values.length === 0) return "text";
  const nonNull = values.filter((v) => v != null && v !== "");
  if (nonNull.length === 0) return "text";
  const sample = nonNull[0];
  if (typeof sample === "number" || (!isNaN(Number(sample)) && sample !== "")) {
    return "number";
  }
  if (sample === "yes" || sample === "no" || sample === true || sample === false) {
    return "yes_no";
  }
  if (typeof sample === "string" && !isNaN(Number(sample)) && Number(sample) >= 1 && Number(sample) <= 5) {
    return "scale_1_5";
  }
  return "text";
}

function computeScaleInsights(records: any[], scoreKey: string) {
  const scores = records.map((r) => Number(r[scoreKey])).filter((n) => !isNaN(n));
  if (scores.length === 0) {
    return { avg: null, distribution: {}, trend: [], response_count: 0, trend_direction: "insufficient_data" };
  }
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const distribution: Record<string, number> = {};
  for (let i = 1; i <= 5; i++) distribution[String(i)] = 0;
  for (const s of scores) distribution[String(Math.round(s))]++;

  const trend = buildDailyTrend(records, (r) => Number(r[scoreKey]));
  const trendDirection = computeTrendDirection(trend);

  return { avg: round2(avg), distribution, trend, response_count: scores.length, trend_direction: trendDirection };
}

function computeCustomInsights(records: any[], key: string, responseType: string, anchoredOptions: string[] | null) {
  const answers = records.map((r) => r.custom_answers[key]).filter((v) => v != null && v !== "");
  if (answers.length === 0) {
    return { avg: null, distribution: {}, trend: [], response_count: 0, trend_direction: "insufficient_data", recent_answers: [] };
  }

  if (responseType === "number") {
    const nums = answers.map((a) => Number(a)).filter((n) => !isNaN(n));
    if (nums.length === 0) return { avg: null, distribution: {}, trend: [], response_count: 0, trend_direction: "insufficient_data", recent_answers: answers.slice(0, 10) };
    const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
    const trend = buildDailyTrend(records, (r) => Number(r.custom_answers[key]));
    return { avg: round2(avg), distribution: {}, trend, response_count: nums.length, trend_direction: computeTrendDirection(trend), recent_answers: [] };
  }

  if (responseType === "scale_1_5") {
    const nums = answers.map((a) => Number(a)).filter((n) => !isNaN(n) && n >= 1 && n <= 5);
    if (nums.length === 0) return { avg: null, distribution: {}, trend: [], response_count: 0, trend_direction: "insufficient_data", recent_answers: answers.slice(0, 10) };
    const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
    const distribution: Record<string, number> = {};
    for (let i = 1; i <= 5; i++) distribution[String(i)] = 0;
    for (const n of nums) distribution[String(n)]++;
    const trend = buildDailyTrend(records, (r) => Number(r.custom_answers[key]));
    return { avg: round2(avg), distribution, trend, response_count: nums.length, trend_direction: computeTrendDirection(trend), recent_answers: [] };
  }

  if (responseType === "yes_no") {
    const yesCount = answers.filter((a) => a === "yes" || a === true || a === "Yes").length;
    const noCount = answers.filter((a) => a === "no" || a === false || a === "No").length;
    const distribution: Record<string, number> = { yes: yesCount, no: noCount };
    const trend = buildDailyTrend(records, (r) => {
      const v = r.custom_answers[key];
      return v === "yes" || v === true || v === "Yes" ? 1 : 0;
    });
    const yesPct = answers.length > 0 ? Math.round((yesCount / answers.length) * 100) : 0;
    return { avg: yesPct, distribution, trend, response_count: answers.length, trend_direction: computeTrendDirection(trend), recent_answers: [], avg_label: `${yesPct}% yes` };
  }

  if (responseType === "anchored_choices") {
    const distribution: Record<string, number> = {};
    for (const opt of anchoredOptions || []) distribution[opt] = 0;
    for (const a of answers) {
      const optKey = String(a);
      distribution[optKey] = (distribution[optKey] || 0) + 1;
    }
    const trend = buildDailyTrendCount(records);
    return { avg: null, distribution, trend, response_count: answers.length, trend_direction: "stable", recent_answers: [] };
  }

  // text or unknown
  const trend = buildDailyTrendCount(records);
  return { avg: null, distribution: {}, trend, response_count: answers.length, trend_direction: "stable", recent_answers: answers.slice(0, 10) };
}

function buildDailyTrend(records: any[], valueFn: (r: any) => number) {
  const byDate = new Map<string, { sum: number; count: number }>();
  for (const r of records) {
    const d = r.check_in_date;
    if (!d) continue;
    const v = valueFn(r);
    if (isNaN(v)) continue;
    if (!byDate.has(d)) byDate.set(d, { sum: 0, count: 0 });
    const entry = byDate.get(d);
    entry.sum += v;
    entry.count++;
  }
  return Array.from(byDate.entries())
    .map(([date, { sum, count }]) => ({ date, value: round2(sum / count), count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function buildDailyTrendCount(records: any[]) {
  const byDate = new Map<string, number>();
  for (const r of records) {
    const d = r.check_in_date;
    if (!d) continue;
    byDate.set(d, (byDate.get(d) || 0) + 1);
  }
  return Array.from(byDate.entries())
    .map(([date, count]) => ({ date, value: count, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function computeTrendDirection(trend: { value: number; count: number }[]): string {
  if (trend.length < 4) return "insufficient_data";
  const mid = Math.floor(trend.length / 2);
  const firstHalf = trend.slice(0, mid);
  const secondHalf = trend.slice(mid);
  const avgFirst = firstHalf.reduce((a, b) => a + b.value, 0) / firstHalf.length;
  const avgSecond = secondHalf.reduce((a, b) => a + b.value, 0) / secondHalf.length;
  const diff = avgSecond - avgFirst;
  const threshold = 0.2;
  if (diff > threshold) return "improving";
  if (diff < -threshold) return "declining";
  return "stable";
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
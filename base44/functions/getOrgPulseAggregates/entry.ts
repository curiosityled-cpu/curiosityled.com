/**
 * getOrgPulseAggregates — Category B privacy-safe aggregate signals for HR/admins.
 *
 * Returns ONLY group-level, anonymized insights. Never individual data.
 * Enforces minimum group size (n≥5) before any metric is shown.
 * Respects the privacy taxonomy: Category A data is never included.
 *
 * Accessible by: Admin Level 2+, Super Administrator, Platform Admin only.
 *
 * Returns:
 *   - % of managers reporting overload ≥2x this week (no names)
 *   - % with energy trending stable/improving vs declining
 *   - top development themes across managers
 *   - engagement with Atreus (check-in completion rate)
 *   - org-level risk bands (high/medium/low) — counts only, no names
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveHRBPManagerEmails } from '../../shared/portfolioData.ts';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';
import { enforceModule } from '../../shared/moduleGate.ts';

const ADMIN_ROLES = ['admin', 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'];
const MIN_GROUP_SIZE = 5; // never show metrics for groups smaller than this

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    const userRole = user?.app_role || user?.data?.app_role || user?.role;

    // Admins see org-wide aggregates; HRBPs see only their resolved portfolio.
    if (!user || ![...ADMIN_ROLES, 'HRBP'].includes(userRole)) {
      return Response.json({ error: 'Forbidden: Admin or HRBP access required' }, { status: 403 });
    }

    // The tenant is resolved on the server from the caller's session and their
    // selection (validated against what they may act on), never trusted from a
    // bare membership field that can drift. Without this, an administrator
    // looking at one organisation saw aggregates pooled across every tenant.
    const body = await req.json().catch(() => ({}));
    const tenant = await resolveActiveClient(base44, user, body?.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);
    const tenantId = tenant.client_id || null;

    // Package boundary: org-wide aggregates are cross-team insight, a Growth
    // module. The resolved tenant decides.
    const gate = await enforceModule(base44, tenantId, 'cross_team_analytics', {
      actorEmail: user?.email,
      source: 'getOrgPulseAggregates',
    });
    if (gate) return gate;

    // Load all manager trends (aggregated signals only — never raw pulses)
    let allTrends = await base44.asServiceRole.entities.ManagerTrends.list('-last_trend_computed_at', 500);

    // Security: Tenant scoping — a resolved tenant sees only its own managers.
    if (tenantId) {
      allTrends = allTrends.filter(t => t.client_id === tenantId);
    }

    // HRBP scoping: narrow to the managers in this HRBP's resolved portfolio
    // (own assignments + active delegations). Admins keep org-wide visibility.
    if (userRole === 'HRBP') {
      const { managers } = await resolveHRBPManagerEmails(base44, user.email);
      const portfolioEmails = new Set(managers.map((m) => m.email));
      allTrends = allTrends.filter((t) => portfolioEmails.has(t.user_email));
    }

    const totalManagers = allTrends.length;
    let activeEngagers = allTrends.filter(t => (t.data_points_14d || 0) >= 3).length;

    // ─── Participation ──────────────────────────────────────────────────────
    // Read from the check-ins themselves, not from computed trends. Trends are
    // only written nightly and only for people with enough history, so a tenant
    // that checks in every day could otherwise be told that nobody is.
    let peopleCheckingIn: number | null = null;
    let participationSource = 'manager_trends';
    if (tenantId) {
      const since = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
      const checkIns = await base44.asServiceRole.entities.DailyCheckIn.filter(
        { client_id: tenantId, check_in_date: { $gte: since } },
        null,
        2000
      ).catch(() => []);
      const perPerson = new Map<string, number>();
      for (const row of (Array.isArray(checkIns) ? checkIns : checkIns?.items || [])) {
        const email = (row.user_email || '').toLowerCase();
        if (email) perPerson.set(email, (perPerson.get(email) || 0) + 1);
      }
      peopleCheckingIn = perPerson.size;
      activeEngagers = [...perPerson.values()].filter((n) => n >= 3).length;
      participationSource = 'check_ins';
    }

    // ─── Tiered disclosure ──────────────────────────────────────────────────
    // Below the group threshold an organisation used to get a flat refusal and
    // nothing else, so a three-person BPO team saw no wellbeing read at all.
    // Participation is a count of people and identifies no one, so it is always
    // shown. Distribution, trends and rates still need the full group, and each
    // suppressed block states why rather than silently disappearing.
    const participation = {
      managers_with_trend_data: totalManagers,
      people_checking_in: peopleCheckingIn,
      active_engagers: activeEngagers,
      source: participationSource,
      note: 'Counts of people only — no scores, trends or check-in content.',
    };

    const suppressedBlocks = [
      'energy',
      'overload',
      'confidence',
      'resilience',
      'development',
      'identity_friction',
      'sustainability',
    ].map((block) => ({
      block,
      reason: `Needs ${MIN_GROUP_SIZE} managers with trend data; this organisation has ${totalManagers}.`,
    }));

    if (totalManagers < MIN_GROUP_SIZE) {
      return Response.json({
        suppressed: true,
        tier: 'participation_only',
        reason: `Signal distribution needs at least ${MIN_GROUP_SIZE} managers with trend data. This organisation has ${totalManagers}, so only participation is shown — enough to see whether people are checking in, without exposing anyone's scores.`,
        total_managers: totalManagers,
        minimum_required: MIN_GROUP_SIZE,
        participation,
        suppressed_blocks: suppressedBlocks,
      });
    }

    // ─── Energy & overload aggregates ────────────────────────────────────────
    const energyDistribution = {
      improving: allTrends.filter(t => t.energy_trend === 'improving').length,
      stable: allTrends.filter(t => t.energy_trend === 'stable').length,
      declining: allTrends.filter(t => t.energy_trend === 'declining').length,
      insufficient_data: allTrends.filter(t => t.energy_trend === 'insufficient_data').length,
    };

    const overloadRiskBands = {
      high: allTrends.filter(t => (t.overload_pattern_strength || 0) >= 70).length,
      moderate: allTrends.filter(t => (t.overload_pattern_strength || 0) >= 40 && (t.overload_pattern_strength || 0) < 70).length,
      low: allTrends.filter(t => (t.overload_pattern_strength || 0) < 40).length,
    };

    const stretchedFrequently = allTrends.filter(t => (t.stretch_frequency_14d || 0) >= 5).length;

    // ─── Confidence aggregates ────────────────────────────────────────────────
    const confidenceDistribution = {
      improving: allTrends.filter(t => t.confidence_trend === 'improving').length,
      stable: allTrends.filter(t => t.confidence_trend === 'stable').length,
      declining: allTrends.filter(t => t.confidence_trend === 'declining').length,
    };

    // ─── Resilience aggregates ────────────────────────────────────────────────
    const resilienceDistribution = {
      improving: allTrends.filter(t => t.resilience_trend === 'improving').length,
      stable: allTrends.filter(t => t.resilience_trend === 'stable').length,
      declining: allTrends.filter(t => t.resilience_trend === 'declining').length,
    };

    // ─── Identity friction aggregate ──────────────────────────────────────────
    // Only show if above MIN_GROUP_SIZE threshold — otherwise suppress
    const identityFrictionCount = allTrends.filter(t => t.identity_friction_active === true).length;
    // Suppression follows the size of the group being described, not the number
    // of people carrying the signal: at eleven managers a zero count identifies
    // nobody, while at three it does. Keying it off the count meant a healthy
    // organisation was told its group was "too small" when it was not.
    const identityFrictionRate = totalManagers >= MIN_GROUP_SIZE
      ? Math.round((identityFrictionCount / totalManagers) * 100)
      : null;

    // ─── Learning stall aggregate ─────────────────────────────────────────────
    const learningStallCount = allTrends.filter(t => t.learning_stall_detected === true).length;
    const learningStallRate = Math.round((learningStallCount / totalManagers) * 100);

    // ─── Delegation gap aggregate ─────────────────────────────────────────────
    const delegationGapCount = allTrends.filter(t => (t.delegation_gap_count_7d || 0) >= 2).length;
    const delegationGapRate = Math.round((delegationGapCount / totalManagers) * 100);

    // ─── Sustainability: load versus growth divergence ────────────────────────
    // Managers whose self-reported load stayed high while growth stayed low.
    // The signal was computed nightly and never surfaced anywhere.
    const divergenceCount = allTrends.filter(t => (t.workload_growth_divergence_days || 0) >= 2).length;
    const average = (values: number[]) => {
      const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
      return clean.length
        ? Math.round((clean.reduce((a, b) => a + b, 0) / clean.length) * 10) / 10
        : null;
    };

    // ─── Engagement with Atreus ───────────────────────────────────────────────
    // Count managers with ≥3 check-ins in 14 days (active engagers)
    const checkInEngagementRate = Math.round((activeEngagers / totalManagers) * 100);

    // ─── Operator risk trajectory aggregate ──────────────────────────────────
    const riskTrajectory = {
      increasing: allTrends.filter(t => t.operator_risk_trajectory === 'increasing').length,
      stable: allTrends.filter(t => t.operator_risk_trajectory === 'stable').length,
      decreasing: allTrends.filter(t => t.operator_risk_trajectory === 'decreasing').length,
    };

    // Log aggregate access (not individual)
    await base44.asServiceRole.entities.PulseAccessLog.create({
      accessed_by: user.email,
      target_email: 'aggregate',
      entity_accessed: 'ManagerTrends',
      fields_accessed: ['energy_trend', 'confidence_trend', 'resilience_trend', 'overload_pattern_strength', 'learning_stall_detected', 'delegation_gap_count_7d'],
      reason_code: 'privacy_audit',
      function_name: 'getOrgPulseAggregates',
      timestamp: new Date().toISOString(),
      record_count: totalManagers,
      scope: userRole === 'HRBP' ? 'portfolio' : 'org_wide',
    });

    return Response.json({
      meta: {
        total_managers: totalManagers,
        minimum_group_size: MIN_GROUP_SIZE,
        data_freshness: 'Based on ManagerTrends last computed nightly',
        privacy_notice: 'All metrics are aggregate only. No individual manager data is included. Metrics below minimum group size are suppressed.',
      },
      energy: {
        distribution: energyDistribution,
        stretched_frequently_pct: Math.round((stretchedFrequently / totalManagers) * 100),
        note: 'Based on self-reported energy over 14 days. No individual attribution.',
      },
      overload: {
        risk_bands: overloadRiskBands,
        risk_trajectory: riskTrajectory,
        note: 'Risk score computed from meeting load, self-report, and goal stagnation signals. No individual attribution.',
      },
      confidence: {
        distribution: confidenceDistribution,
        declining_pct: Math.round((confidenceDistribution.declining / totalManagers) * 100),
        note: 'Self-reported confidence trend. Always private at individual level.',
      },
      resilience: {
        distribution: resilienceDistribution,
        note: 'Self-reported resilience trend. Always private at individual level.',
      },
      development: {
        learning_stall_rate_pct: learningStallRate,
        delegation_gap_rate_pct: delegationGapRate,
        note: 'Percentage of managers with learning inertia > 7 days or repeated delegation intention-action gaps.',
      },
      engagement: {
        check_in_engagement_rate_pct: checkInEngagementRate,
        active_engagers: activeEngagers,
        note: 'Managers who completed ≥3 check-ins in the last 14 days.',
      },
      identity_friction: identityFrictionRate !== null
        ? { rate_pct: identityFrictionRate, note: 'Aggregate rate of identity friction signals. Suppressed if group < 5.' }
        : { suppressed: true, reason: 'Group too small to show without risk of identification.' },
      sustainability: {
        load_growth_divergence: {
          managers: divergenceCount,
          rate_pct: Math.round((divergenceCount / totalManagers) * 100),
          note: 'Managers with two or more days where load was high and growth low in the last 14 days.',
        },
        avg_load_7d: average(allTrends.map((t) => t.avg_load_7d)),
        avg_growth_7d: average(allTrends.map((t) => t.avg_growth_7d)),
        note: 'Self-reported 7-day averages across the group. No individual attribution.',
      },
      participation,
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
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
import { trendDirection, averageOf, isLoadGrowthDivergenceDay } from '../../shared/behaviorTrends.ts';
import { resolveLihConfiguration } from '../../shared/lihConfiguration.ts';
import { cachedRows } from '../../shared/readCache.ts';
import {
  getEnabledMeasureKeys,
  customQuestionsEnabled,
  getPreset,
  MEASURE_KEYS,
} from '../../shared/checkInPresets.ts';

const ADMIN_ROLES = ['admin', 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'];
const PRIVACY_FLOOR = 5; // platform floor — no organisation may describe a smaller group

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

    // The organisation's own privacy floor, which may be raised above the
    // platform minimum but never lowered. Read here so the suppression reasons
    // below state the threshold actually applied to this organisation.
    const configRows = tenantId
      ? await base44.asServiceRole.entities.LihConfiguration
          .filter({ client_id: tenantId }, '-updated_at', 1)
          .catch(() => [])
      : [];
    const minGroupSize = Math.max(
      PRIVACY_FLOOR,
      resolveLihConfiguration(Array.isArray(configRows) ? configRows[0] : configRows?.items?.[0])
        .minimum_group_size,
    );

    // ─── Which wellbeing questions this organisation actually asks ───────────
    // The section reports on the question categories the tenant currently asks
    // in its check-ins — the standard measures it has switched on, plus its own
    // active custom questions — and nothing else. A measure switched off is not
    // reported, and a custom question is only reported while it is active.
    const checkInConfig = tenant.client?.settings?.check_in_config || {};
    const enabledMeasureKeys = getEnabledMeasureKeys(checkInConfig);
    const includeCustomQuestions = customQuestionsEnabled(checkInConfig);
    const measureLabels = getPreset(checkInConfig.preset_id).measures
      .reduce((acc: Record<string, string>, m) => {
        acc[m.key] = m.label;
        return acc;
      }, {});
    const customQuestionRows = tenantId && includeCustomQuestions
      ? await base44.asServiceRole.entities.CheckInCustomQuestion
          .filter({ client_id: tenantId, is_active: true }, 'display_order', 200)
          .catch(() => [])
      : [];
    const activeCustomQuestions = Array.isArray(customQuestionRows)
      ? customQuestionRows
      : customQuestionRows?.items || [];

    // Load all manager trends (aggregated signals only — never raw pulses).
    // Every caller reads these same rows and then scopes them, so the shared
    // read is held for a minute instead of repeated on every visit.
    let allTrends = await cachedRows('manager_trends', () =>
      base44.asServiceRole.entities.ManagerTrends.list('-last_trend_computed_at', 500)
    );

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

    // ─── Check-in source data ───────────────────────────────────────────────
    // Participation is read from the check-ins themselves, never from computed
    // trends: trends are written nightly and only for people with enough
    // history, so a tenant checking in every day could otherwise be told that
    // nobody is. The same rows are what let a newly onboarded organisation see
    // a distribution before its first nightly run.
    // One window for the whole read: 14 days is the window the signals are
    // described in on screen, and it is the window the nightly engine uses for
    // the energy and confidence directions it derives from check-in pulses.
    type CheckInPerson = {
      count: number;
      energy: number[];
      confidence: number[];
      load7d: number[];
      growth7d: number[];
      divergenceDays: number;
    };
    let peopleCheckingIn: number | null = null;
    // Kept apart from the trend-derived count: the nightly rows and the
    // check-in records are different touchpoints, and the engagement card has
    // always reported the former. Only an organisation with no trend rows is
    // described from its check-ins.
    let checkInEngagers = 0;
    let participationSource = 'manager_trends';
    const checkInPeople = new Map<string, CheckInPerson>();
    // Per-question aggregates for the categories this organisation actually asks.
    const measureScores: Record<string, number[]> = {
      energy: [],
      confidence: [],
      focus: [],
      load: [],
      growth: [],
    };
    const customAnswers: Record<string, any[]> = {};

    if (tenantId) {
      const dayString = (daysAgo: number) =>
        new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
      const since14 = dayString(14);
      const since7 = dayString(7);

      const raw = await base44.asServiceRole.entities.DailyCheckIn.filter(
        { client_id: tenantId, check_in_date: { $gte: since14 } },
        'check_in_date',
        3000
      ).catch(() => []);
      const rows = (Array.isArray(raw) ? raw : raw?.items || [])
        .slice()
        .sort((a, b) => String(a.check_in_date || '').localeCompare(String(b.check_in_date || '')));

      for (const row of rows) {
        const email = (row.user_email || '').toLowerCase();
        if (!email) continue;
        const person = checkInPeople.get(email) || {
          count: 0,
          energy: [],
          confidence: [],
          load7d: [],
          growth7d: [],
          divergenceDays: 0,
        };
        const day = String(row.check_in_date || '');
        person.count += 1;
        for (const key of MEASURE_KEYS) {
          const value = row[`${key}_score`];
          if (typeof value === 'number') measureScores[key].push(value);
        }
        if (row.custom_answers && typeof row.custom_answers === 'object') {
          for (const [questionKey, answer] of Object.entries(row.custom_answers)) {
            if (answer === null || answer === undefined || answer === '') continue;
            if (!customAnswers[questionKey]) customAnswers[questionKey] = [];
            customAnswers[questionKey].push(answer);
          }
        }
        if (typeof row.energy_score === 'number') person.energy.push(row.energy_score);
        if (typeof row.confidence_score === 'number') person.confidence.push(row.confidence_score);
        if (day >= since7) {
          if (typeof row.load_score === 'number') person.load7d.push(row.load_score);
          if (typeof row.growth_score === 'number') person.growth7d.push(row.growth_score);
        }
        if (isLoadGrowthDivergenceDay(row.load_score, row.growth_score)) {
          person.divergenceDays += 1;
        }
        checkInPeople.set(email, person);
      }

      peopleCheckingIn = checkInPeople.size;
      checkInEngagers = [...checkInPeople.values()].filter((p) => p.count >= 3).length;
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
      active_engagers: (peopleCheckingIn ?? 0) > 0 ? checkInEngagers : activeEngagers,
      source: participationSource,
      note: 'Counts of people only — no scores, trends or check-in content.',
    };

    // ─── Active question categories ──────────────────────────────────────────
    // One entry per question this organisation currently asks. Only these are
    // reported, so the section can never describe a measure the tenant has
    // switched off, or a custom question it has retired.
    const countValues = (values: any[]) =>
      values.reduce((acc: Record<string, number>, value) => {
        const key = String(value);
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});

    const buildQuestionCategories = () => {
      const categories: any[] = [];

      for (const key of enabledMeasureKeys) {
        const scores = measureScores[key] || [];
        const suppressed = scores.length < minGroupSize;
        categories.push({
          key,
          kind: 'standard',
          label: measureLabels[key] || key,
          response_type: 'scale_1_5',
          respondents: scores.length,
          suppressed,
          suppressed_reason: suppressed
            ? `Needs ${minGroupSize} people answering this question; ${scores.length} answered in the last 14 days.`
            : null,
          average: suppressed ? null : Number(averageOf(scores).toFixed(2)),
          distribution: suppressed ? null : countValues(scores),
          note: 'Self-reported on a 1–5 scale over the last 14 days. No individual attribution.',
        });
      }

      if (!includeCustomQuestions) return categories;

      for (const question of activeCustomQuestions) {
        const answers = customAnswers[question.question_key] || [];
        const suppressed = answers.length < minGroupSize;
        const responseType = question.response_type || 'text';
        const entry: any = {
          key: question.question_key,
          kind: 'custom',
          label: question.title || question.question_key,
          response_type: responseType,
          unit_label: question.unit_label || null,
          respondents: answers.length,
          suppressed,
          suppressed_reason: suppressed
            ? `Needs ${minGroupSize} people answering this question; ${answers.length} answered in the last 14 days.`
            : null,
          note: responseType === 'text'
            ? 'Free-text answers stay private to the person who wrote them; only the response count is shown.'
            : 'Answers to this organisation’s own question, aggregated over the last 14 days.',
        };

        if (!suppressed) {
          if (responseType === 'number' || responseType === 'scale_1_5') {
            const numeric = answers
              .map((answer) => Number(answer))
              .filter((value) => Number.isFinite(value));
            entry.average = numeric.length ? Number(averageOf(numeric).toFixed(2)) : null;
            entry.distribution = numeric.length ? countValues(numeric) : null;
          } else if (responseType === 'yes_no') {
            const yes = answers.filter(
              (answer) =>
                answer === true ||
                String(answer).toLowerCase() === 'yes' ||
                String(answer) === '1',
            ).length;
            entry.yes_pct = Math.round((yes / answers.length) * 100);
          } else if (responseType === 'anchored_choices') {
            entry.options = question.anchored_choices_options || [];
            entry.distribution = countValues(answers);
          } else {
            entry.text_responses = answers.length;
          }
        }

        categories.push(entry);
      }

      return categories;
    };

    const questionCategories = buildQuestionCategories();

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
      reason: `Needs ${minGroupSize} people with recent check-ins; this organisation has ${peopleCheckingIn ?? 0}.`,
    }));

    // The nightly engine writes the ManagerTrends rows this function used to
    // depend on entirely, so an organisation onboarded yesterday had nothing to
    // distribute and saw participation only. The check-ins themselves carry the
    // same self-report, so the distribution is computed from them until the
    // nightly rows exist. One shared trend definition serves both paths.
    const checkInGroupSize = peopleCheckingIn ?? 0;
    const useCheckInSignals = totalManagers < minGroupSize && checkInGroupSize >= minGroupSize;

    if (totalManagers < minGroupSize && !useCheckInSignals) {
      return Response.json({
        suppressed: true,
        tier: 'participation_only',
        synthetic: tenant.client?.settings?.succession_demo === true,
        reason: `Signal distribution needs at least ${minGroupSize} people with recent check-ins. This organisation has ${checkInGroupSize}, so only participation is shown — enough to see whether people are checking in, without exposing anyone's scores.`,
        total_managers: totalManagers,
        minimum_required: minGroupSize,
        participation,
        suppressed_blocks: suppressedBlocks,
      });
    }

    if (useCheckInSignals) {
      const people = [...checkInPeople.values()];
      const groupSize = people.length;

      const energyDistribution = { improving: 0, stable: 0, declining: 0, insufficient_data: 0 };
      const confidenceDistribution = { improving: 0, stable: 0, declining: 0 };
      for (const person of people) {
        energyDistribution[trendDirection(person.energy)] += 1;
        const confidence = trendDirection(person.confidence);
        if (confidence !== 'insufficient_data') confidenceDistribution[confidence] += 1;
      }

      const divergenceCount = people.filter((p) => p.divergenceDays >= 2).length;

      // Signals that genuinely cannot be derived from a check-in are named
      // rather than shown as a zero: a false zero reads as good news.
      const reasonOverload = 'Awaiting the nightly pattern engine — overload risk combines meeting load with operator-mode responses, which are not computed for this organisation yet.';
      const reasonResilience = 'Awaiting the nightly pattern engine — the resilience signal is not computed for this organisation yet.';
      const reasonDevelopment = 'Awaiting the nightly pattern engine — learning activity and the delegation loop are not computed for this organisation yet.';
      const reasonIdentity = 'Awaiting the nightly pattern engine — identity friction signals are not computed for this organisation yet.';
      const reasonStretched = 'Awaiting the nightly pattern engine — this needs the energy level recorded on check-in pulses.';

      const unavailable = [
        { block: 'overload', reason: reasonOverload },
        { block: 'resilience', reason: reasonResilience },
        { block: 'development', reason: reasonDevelopment },
        { block: 'identity_friction', reason: reasonIdentity },
        { block: 'stretched_frequently', reason: reasonStretched },
      ];

      await base44.asServiceRole.entities.PulseAccessLog.create({
        accessed_by: user.email,
        target_email: 'aggregate',
        entity_accessed: 'DailyCheckIn',
        fields_accessed: ['energy_score', 'confidence_score', 'load_score', 'growth_score'],
        reason_code: 'privacy_audit',
        function_name: 'getOrgPulseAggregates',
        timestamp: new Date().toISOString(),
        record_count: groupSize,
      }).catch(() => {});

      return Response.json({
        meta: {
          total_managers: groupSize,
          minimum_group_size: minGroupSize,
          synthetic: tenant.client?.settings?.succession_demo === true,
          source: 'check_ins',
          data_freshness: 'Computed from check-ins over the last 14 days. The nightly pattern engine has not run for this organisation yet, so the signals that need it are listed as awaiting computation.',
          privacy_notice: 'All metrics are aggregate only. No individual manager data is included. Metrics below minimum group size are suppressed.',
        },
        energy: {
          distribution: energyDistribution,
          stretched_frequently_pct: null,
          stretched_reason: reasonStretched,
          note: 'Direction of self-reported energy across each person’s own check-ins. No individual attribution.',
        },
        confidence: {
          distribution: confidenceDistribution,
          declining_pct: Math.round((confidenceDistribution.declining / groupSize) * 100),
          note: 'Direction of self-reported confidence across each person’s own check-ins. Always private at individual level.',
        },
        resilience: { suppressed: true, reason: reasonResilience },
        overload: { suppressed: true, reason: reasonOverload },
        development: { suppressed: true, reason: reasonDevelopment },
        identity_friction: { suppressed: true, reason: reasonIdentity },
        sustainability: {
          load_growth_divergence: {
            managers: divergenceCount,
            rate_pct: Math.round((divergenceCount / groupSize) * 100),
            note: 'People with two or more days where load was high and growth low in the last 14 days.',
          },
          avg_load_7d: averageOf(people.flatMap((p) => p.load7d)),
          avg_growth_7d: averageOf(people.flatMap((p) => p.growth7d)),
          note: 'Self-reported 7-day averages across the group. No individual attribution.',
        },
        engagement: {
          check_in_engagement_rate_pct: Math.round((checkInEngagers / groupSize) * 100),
          active_engagers: checkInEngagers,
          note: 'People who completed ≥3 check-ins in the last 14 days.',
        },
        participation: {
          ...participation,
          managers_with_trend_data: totalManagers,
          people_checking_in: groupSize,
          active_engagers: checkInEngagers,
          source: 'check_ins',
        },
        suppressed_blocks: unavailable,
        question_categories: questionCategories,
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
    // Only show if above minGroupSize threshold — otherwise suppress
    const identityFrictionCount = allTrends.filter(t => t.identity_friction_active === true).length;
    // Suppression follows the size of the group being described, not the number
    // of people carrying the signal: at eleven managers a zero count identifies
    // nobody, while at three it does. Keying it off the count meant a healthy
    // organisation was told its group was "too small" when it was not.
    const identityFrictionRate = totalManagers >= minGroupSize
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
    });

    return Response.json({
      meta: {
        total_managers: totalManagers,
        minimum_group_size: minGroupSize,
        synthetic: tenant.client?.settings?.succession_demo === true,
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
        avg_load_7d: averageOf(allTrends.map((t) => t.avg_load_7d)),
        avg_growth_7d: averageOf(allTrends.map((t) => t.avg_growth_7d)),
        note: 'Self-reported 7-day averages across the group. No individual attribution.',
      },
      participation,
      question_categories: questionCategories,
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
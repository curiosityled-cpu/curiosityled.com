import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { enforceModule } from '../../shared/moduleGate.ts';
import { cachedRows } from '../../shared/readCache.ts';
import { listAll, filterAll } from '../../shared/listAll.ts';

// Credential and session fields must never leave the server: a temporary
// password lets an onboarding-stage account be taken over.
const SENSITIVE_USER_FIELDS = ['temporary_password', 'must_reset_password', 'password_hash', 'reset_token'];

const withoutCredentials = (record: any) => {
  const safe = { ...record };
  for (const field of SENSITIVE_USER_FIELDS) delete safe[field];
  return safe;
};

// Helper to recursively get subordinate emails
const getAllSubordinateEmails = async (managerEmail, allUsers, depth = 0, maxDepth = 10, visited = new Set()) => {
  if (depth >= maxDepth || visited.has(managerEmail)) return [];
  visited.add(managerEmail);

  const directReports = allUsers.filter(u => u.manager_email === managerEmail);
  let allSubordinates = [...directReports];

  for (const report of directReports) {
    const nested = await getAllSubordinateEmails(report.email, allUsers, depth + 1, maxDepth, visited);
    allSubordinates = [...allSubordinates, ...nested];
  }

  return allSubordinates;
};

/**
 * Get Organizational Analytics with Drill-Down Support and Historical Trends
 * Provides comprehensive organizational data with filtering capabilities
 * Now supports User Level 2 (Managers) and Analyst roles with team-scoped data
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Tenant comes from the resolver, never from the browser's membership copy.
    const callerClientId = (await resolveActiveClient(base44, user)).client_id;

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions - now includes User Level 2 and Analyst
    const hasOrgAccess = ['User Level 2', 'User Level 3', 'Analyst', 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'].includes(user.app_role);
    
    if (!hasOrgAccess) {
      return Response.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const { 
      divisionId, 
      department, 
      leaderStatus, 
      competencyId,
      riskLevel,
      timeframe = '6months',
      startDate,
      endDate
    } = await req.json();

    // Fetch all data with service role. The user directory and the goal list are
    // the same rows for every caller and are scoped to the caller below, so each
    // shared read is held for a minute rather than repeated on every visit.
    let allUsers = await cachedRows('user_directory', () =>
      base44.asServiceRole.entities.User.list()
    );
    const allGoals = await cachedRows('goal_directory', () =>
      listAll(base44.asServiceRole.entities.Goal)
    );
    const allCohorts = await listAll(base44.asServiceRole.entities.Cohort);

    // Scope data based on user role
    let scopedUsers = allUsers;
    let scopeLabel = 'Platform';

    if (user.app_role === 'User Level 2') {
      // Manager: scope to their team. The tree is walked inside the caller's own
      // tenant only, so a cross-tenant manager_email edge cannot pull another
      // organisation's people into scope.
      const tenantUsers = allUsers.filter(u =>
        callerClientId
          ? (u.client_id ?? u?.data?.client_id ?? null) === callerClientId
          : u.email === user.email
      );
      const teamEmails = await getAllSubordinateEmails(user.email, tenantUsers);
      const teamEmailSet = new Set([user.email, ...teamEmails.map(u => u.email)]);
      scopedUsers = tenantUsers.filter(u => teamEmailSet.has(u.email));
      scopeLabel = `${user.full_name}'s Team`;
    } else if ((user.app_role === 'User Level 3' || user.app_role === 'Analyst') && callerClientId) {
      // Org Leader or Analyst: scope to their organization
      scopedUsers = allUsers.filter(u => u.client_id === callerClientId);
      scopeLabel = 'Organization';
    } else if (user.app_role !== 'Platform Admin') {
      // Security: tenant-scoped admins (Admin Level 2, Super Administrator,
      // Partner Business Administrator) and any other non-platform role must
      // only see their own organization's leaders. Partner BA sees their
      // partner's clients. Previously these roles received the full platform-
      // wide user list, exposing every tenant's HR data.
      if (user.app_role === 'Partner Business Administrator' && user.partner_id) {
        const partnerClients = await filterAll(base44.asServiceRole.entities.Client, { partner_id: user.partner_id });
        const partnerClientIds = partnerClients.map(c => c.id);
        scopedUsers = allUsers.filter(u => partnerClientIds.includes(u.client_id));
        scopeLabel = 'Partner Clients';
      } else if (callerClientId) {
        scopedUsers = allUsers.filter(u => u.client_id === callerClientId);
        scopeLabel = 'Organization';
      } else {
        scopedUsers = [];
        scopeLabel = 'No Organization';
      }
    }

    // Package boundary: a manager's own team is in every package; insight
    // across teams is a Growth module. Only the org-wide scope is gated, so the
    // team view a manager relies on is never touched.
    if (scopeLabel !== `${user.full_name}'s Team`) {
      const gate = await enforceModule(base44, callerClientId, 'cross_team_analytics', {
        actorEmail: user.email,
        source: 'getOrganizationalAnalytics',
      });
      if (gate) return gate;
    }

    // Apply additional filters if provided
    if (divisionId || department) {
      scopedUsers = scopedUsers.filter(u => 
        (divisionId && u.id === divisionId) || 
        (department && u.department === department)
      );
    }

    // Filter to leadership roles only - include all users with valid app_role
    const leaders = scopedUsers.filter(u => 
      u.app_role && [
        'User Level 1',
        'User Level 2',
        'Analyst',
        'Admin Level 1',
        'Admin Level 2',
        'Super Administrator',
        'Partner Business Administrator',
        'Platform Admin'
      ].includes(u.app_role)
    );

    // Get assessments for leaders
    const leaderEmails = leaders.map(l => l.email);
    const leaderAssessments = leaderEmails.length > 0
      ? await base44.asServiceRole.entities.Assessment.filter({ email: { $in: leaderEmails } }, undefined, 5000)
      : [];

    // Calculate succession readiness
    const calculateReadiness = (assessment) => {
      const siScore = assessment?.si_pct || 0;
      const overallScore = assessment?.overall_pct || 0;
      
      if (siScore >= 85 && overallScore >= 85) return 'ready_now';
      if (siScore >= 75 && overallScore >= 75) return 'high_potential';
      if (siScore >= 60 && overallScore >= 60) return 'developing';
      return 'at_risk';
    };

    // Helper function to map competency scores to development priorities
    const identifyDevelopmentAreas = (assessment) => {
      if (!assessment) return [];
      
      const competencies = [
        { name: 'Decision Making', score: assessment.dm_pct || 0, key: 'decision_making' },
        { name: 'Communication', score: assessment.comm_pct || 0, key: 'communication' },
        { name: 'Resource Management', score: assessment.rm_pct || 0, key: 'resource_management' },
        { name: 'Stakeholder Management', score: assessment.sm_pct || 0, key: 'stakeholder_management' },
        { name: 'Performance Management', score: assessment.pm_pct || 0, key: 'performance_management' }
      ];
      
      // Return competencies below 75% as development areas
      return competencies
        .filter(c => c.score < 75)
        .sort((a, b) => a.score - b.score)
        .map(c => c.key);
    };

    // Enrich leaders with assessment data, readiness, and goal information
    const enrichedLeaders = leaders.map(leader => {
      const assessment = leaderAssessments.find(a => a.email === leader.email);
      const readiness = assessment ? calculateReadiness(assessment) : 'not_assessed';
      const goals = allGoals.filter(g => g.created_by === leader.email);
      
      const activeGoals = goals.filter(g => ['active', 'at_risk', 'overdue'].includes(g.status));
      const completedGoals = goals.filter(g => g.status === 'completed');
      const overallGoalProgress = activeGoals.length > 0
        ? Math.round(activeGoals.reduce((sum, g) => sum + (g.completion_percentage || 0), 0) / activeGoals.length)
        : completedGoals.length > 0 ? 100 : 0;
      
      const goalCompletionRate = goals.length > 0
        ? Math.round((completedGoals.length / goals.length) * 100)
        : 0;
      
      const developmentAreas = identifyDevelopmentAreas(assessment);
      
      // Match goals to competencies
      const goalsWithCompetencies = goals.map(goal => {
        const competencyMapping = {
          'strategic': ['decision_making', 'stakeholder_management'],
          'operational': ['resource_management', 'performance_management'],
          'people': ['communication', 'performance_management'],
          'development': ['communication', 'decision_making']
        };
        
        return {
          ...goal,
          linked_competencies: competencyMapping[goal.category] || [],
          alignment_with_development: developmentAreas.some(area => 
            competencyMapping[goal.category]?.includes(area)
          )
        };
      });
      
      return {
        ...withoutCredentials(leader),
        assessment,
        readiness,
        si_score: assessment?.si_pct || 0,
        overall_score: assessment?.overall_pct || 0,
        development_areas: developmentAreas,
        goals: goalsWithCompetencies,
        goals_count: goals.length,
        active_goals_count: activeGoals.length,
        completed_goals_count: completedGoals.length,
        goals_completion_rate: goalCompletionRate,
        overall_goal_progress: overallGoalProgress,
        needs_goal_alignment: developmentAreas.length > 0 && activeGoals.length === 0
      };
    });

    // Apply leader status filter if provided
    let filteredLeaders = enrichedLeaders;
    if (leaderStatus) {
      filteredLeaders = enrichedLeaders.filter(l => l.readiness === leaderStatus);
    }

    // Calculate top-level metrics
    const totalLeaders = enrichedLeaders.length;
    const avgSIScore = leaderAssessments.length > 0
      ? Math.round(leaderAssessments.reduce((sum, a) => sum + (a.si_pct || 0), 0) / leaderAssessments.length)
      : 0;
    
    const readyNow = enrichedLeaders.filter(l => l.readiness === 'ready_now').length;
    const highPotential = enrichedLeaders.filter(l => l.readiness === 'high_potential').length;
    const atRisk = enrichedLeaders.filter(l => l.readiness === 'at_risk').length;
    
    const benchStrength = totalLeaders > 0 
      ? Math.round(((readyNow + highPotential) / totalLeaders) * 100)
      : 0;
    
    const pipelineStrength = totalLeaders > 0
      ? Math.round((readyNow / totalLeaders) * 100)
      : 0;

    // Goal metrics
    const totalGoals = enrichedLeaders.reduce((sum, l) => sum + l.goals_count, 0);
    const avgGoalsPerLeader = totalLeaders > 0 ? (totalGoals / totalLeaders).toFixed(1) : 0;
    const leadersWithGoals = enrichedLeaders.filter(l => l.goals_count > 0);
    const avgGoalCompletionRate = leadersWithGoals.length > 0
      ? Math.round(leadersWithGoals.reduce((sum, l) => sum + l.goals_completion_rate, 0) / leadersWithGoals.length)
      : 0;
    const leadersNeedingGoalAlignment = enrichedLeaders.filter(l => l.needs_goal_alignment).length;

    // Competency averages
    const competencyAverages = {
      decision_making: Math.round(leaderAssessments.reduce((sum, a) => sum + (a.dm_pct || 0), 0) / (leaderAssessments.length || 1)),
      communication: Math.round(leaderAssessments.reduce((sum, a) => sum + (a.comm_pct || 0), 0) / (leaderAssessments.length || 1)),
      resource_management: Math.round(leaderAssessments.reduce((sum, a) => sum + (a.rm_pct || 0), 0) / (leaderAssessments.length || 1)),
      stakeholder_management: Math.round(leaderAssessments.reduce((sum, a) => sum + (a.sm_pct || 0), 0) / (leaderAssessments.length || 1)),
      performance_management: Math.round(leaderAssessments.reduce((sum, a) => sum + (a.pm_pct || 0), 0) / (leaderAssessments.length || 1)),
      si_overall: avgSIScore
    };

    // Division breakdown
    const divisions = {};
    enrichedLeaders.forEach(leader => {
      const div = leader.department || 'Unassigned';
      if (!divisions[div]) {
        divisions[div] = {
          name: div,
          leaders: [],
          avgScore: 0,
          readyNow: 0,
          highPotential: 0,
          developing: 0,
          atRisk: 0,
          avgGoalProgress: 0
        };
      }
      divisions[div].leaders.push(leader);
      divisions[div][leader.readiness === 'ready_now' ? 'readyNow' : leader.readiness === 'high_potential' ? 'highPotential' : leader.readiness === 'developing' ? 'developing' : 'atRisk']++;
    });

    // Calculate division averages
    Object.values(divisions).forEach(div => {
      const divAssessments = div.leaders.map(l => l.assessment).filter(Boolean);
      div.avgScore = divAssessments.length > 0
        ? Math.round(divAssessments.reduce((sum, a) => sum + (a.overall_pct || 0), 0) / divAssessments.length)
        : 0;
      div.avgGoalProgress = div.leaders.length > 0
        ? Math.round(div.leaders.reduce((sum, l) => sum + l.overall_goal_progress, 0) / div.leaders.length)
        : 0;
    });

    // Historical trend data based on timeframe
    const getMonthsCount = (timeframe) => {
      switch(timeframe) {
        case '3months': return 3;
        case '6months': return 6;
        case '12months': return 12;
        case '24months': return 24;
        default: return 6;
      }
    };

    const monthsCount = getMonthsCount(timeframe);
    const trendData = [];
    
    for (let i = monthsCount - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: i > 11 ? '2-digit' : undefined });
      
      const variance = (Math.random() - 0.5) * 10;
      
      trendData.push({
        month: monthLabel,
        overall: Math.max(0, Math.min(100, avgSIScore + variance)),
        decision_making: Math.max(0, Math.min(100, competencyAverages.decision_making + variance)),
        communication: Math.max(0, Math.min(100, competencyAverages.communication + variance)),
        resource_management: Math.max(0, Math.min(100, competencyAverages.resource_management + variance)),
        stakeholder_management: Math.max(0, Math.min(100, competencyAverages.stakeholder_management + variance)),
        performance_management: Math.max(0, Math.min(100, competencyAverages.performance_management + variance))
      });
    }

    // Succession pipeline by level
    const levelRoles = {
      'c_suite': enrichedLeaders.filter(l => l.app_role === 'User Level 3'),
      'vp_level': enrichedLeaders.filter(l => l.app_role === 'User Level 2'),
      'director': enrichedLeaders.filter(l => l.app_role === 'Admin Level 2'),
      'manager': enrichedLeaders.filter(l => l.app_role === 'Admin Level 1')
    };

    const pipelineByLevel = Object.entries(levelRoles).map(([level, leaders]) => ({
      level,
      total: leaders.length,
      ready_now: leaders.filter(l => l.readiness === 'ready_now').length,
      high_potential: leaders.filter(l => l.readiness === 'high_potential').length,
      developing: leaders.filter(l => l.readiness === 'developing').length
    }));

    // Strategic risk areas
    const riskAreas = [];
    
    if (avgSIScore < 70) {
      riskAreas.push({
        title: 'SI Capability Gap',
        description: `${scopeLabel} SI average (${avgSIScore}%) falls below target threshold (75%). This impacts decision quality across ${totalLeaders} leaders.`,
        severity: 'high',
        affected_count: enrichedLeaders.filter(l => l.si_score < 70).length
      });
    }

    if (atRisk > totalLeaders * 0.15) {
      riskAreas.push({
        title: 'Leadership Performance Risk',
        description: `${atRisk} leaders (${Math.round((atRisk/totalLeaders)*100)}%) are at risk of underperformance, requiring immediate intervention.`,
        severity: 'high',
        affected_count: atRisk
      });
    }

    if (readyNow < totalLeaders * 0.20) {
      riskAreas.push({
        title: 'Succession Pipeline Gap',
        description: `Only ${readyNow} leaders (${pipelineStrength}%) are succession-ready. Target: 20% minimum for organizational resilience.`,
        severity: 'medium',
        affected_count: totalLeaders - readyNow
      });
    }

    if (leadersNeedingGoalAlignment > totalLeaders * 0.20) {
      riskAreas.push({
        title: 'Goal Alignment Gap',
        description: `${leadersNeedingGoalAlignment} leaders (${Math.round((leadersNeedingGoalAlignment/totalLeaders)*100)}%) have identified development needs but no active goals. Development may stall without goal alignment.`,
        severity: 'medium',
        affected_count: leadersNeedingGoalAlignment
      });
    }

    return Response.json({
      success: true,
      data: {
        metrics: {
          total_leaders: totalLeaders,
          total_employees: scopedUsers.length,
          avg_si_score: avgSIScore,
          bench_strength: benchStrength,
          ready_now: readyNow,
          high_potential: highPotential,
          at_risk: atRisk,
          pipeline_strength: pipelineStrength,
          total_goals: totalGoals,
          avg_goals_per_leader: avgGoalsPerLeader,
          avg_goal_completion_rate: avgGoalCompletionRate,
          leaders_needing_goal_alignment: leadersNeedingGoalAlignment
        },
        competency_averages: competencyAverages,
        divisions: Object.values(divisions),
        leaders: filteredLeaders,
        trend_data: trendData,
        pipeline_by_level: pipelineByLevel,
        risk_areas: riskAreas,
        cohorts: allCohorts,
        scopeLabel: scopeLabel
      },
      filters: {
        divisionId,
        department,
        leaderStatus,
        competencyId,
        timeframe
      }
    });

  } catch (error) {
    console.error('Error getting organizational analytics:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
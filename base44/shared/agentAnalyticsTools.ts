/**
 * Agent analytics tools — extracted from invokeAgent for role and tenant
 * security. Both read every person's scores across the tenant through the
 * service role, so they are held to the same role boundary the analytics
 * dashboards enforce. Managers reach their own team through the team view;
 * rank-and-file users get no org-wide reader at all.
 */

const ORG_ANALYTICS_ROLES = ['Analyst', 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'];

const ORG_ANALYTICS_DENIED = {
  message: 'Organization-wide analytics are restricted to analysts and organization administrators. Your own results and your team view are still available.',
  permission_denied: true
};

function orgAnalyticsDenied(user) {
  return !ORG_ANALYTICS_ROLES.includes(user?.app_role || user?.data?.app_role);
}

export async function executeIdentifyOutliers(base44, user, params) {
  if (orgAnalyticsDenied(user)) return ORG_ANALYTICS_DENIED;

  const { dataType, scope, threshold } = params;

  let data = [];

  switch (dataType) {
    case 'assessment_scores':
      const assessments = await base44.asServiceRole.entities.Assessment.filter({
        client_id: user.client_id
      });
      data = assessments.map(a => ({ email: a.email, value: a.overall_pct }));
      break;
    case 'goal_completion':
      const goals = await base44.asServiceRole.entities.Goal.filter({
        client_id: user.client_id,
        status: 'active'
      });
      const byUser = {};
      goals.forEach(g => {
        byUser[g.created_by] = byUser[g.created_by] || [];
        byUser[g.created_by].push(g);
      });
      data = Object.entries(byUser).map(([email, userGoals]) => ({
        email,
        value: Math.round((userGoals.filter(g => g.progress === 100).length / userGoals.length) * 100)
      }));
      break;
  }

  // Calculate statistics
  const values = data.map(d => d.value);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / values.length);

  let outliers = [];

  switch (threshold) {
    case '2_std_dev':
      outliers = data.filter(d => Math.abs(d.value - mean) > 2 * stdDev);
      break;
    case 'top_5_percent':
      const top5Threshold = values.sort((a, b) => b - a)[Math.floor(values.length * 0.05)];
      outliers = data.filter(d => d.value >= top5Threshold);
      break;
    case 'bottom_5_percent':
      const bottom5Threshold = values.sort((a, b) => a - b)[Math.floor(values.length * 0.05)];
      outliers = data.filter(d => d.value <= bottom5Threshold);
      break;
  }

  return {
    message: `**Outlier Analysis (${dataType}):**\n\n📊 **Statistics:**\n• Mean: ${mean.toFixed(1)}\n• Std Dev: ${stdDev.toFixed(1)}\n\n🔍 **Outliers Found:** ${outliers.length}\n\n${outliers.slice(0, 10).map(o => `• ${o.email}: ${o.value}`).join('\n')}`,
    outliers_data: outliers,
    statistics: { mean, stdDev }
  };
}

export async function executeCompareDepartments(base44, user, params) {
  if (orgAnalyticsDenied(user)) return ORG_ANALYTICS_DENIED;

  const { metric = 'avg_score', departments, timeRange = '90days' } = params;

  const allUsers = await base44.asServiceRole.entities.User.filter({
    client_id: user.client_id
  });

  const deptData = {};

  for (const usr of allUsers) {
    const dept = usr.department || 'Unassigned';
    if (!deptData[dept]) {
      deptData[dept] = { users: [], metric_value: 0 };
    }
    deptData[dept].users.push(usr.email);
  }

  // Fetch metric data per department
  for (const [dept, data] of Object.entries(deptData)) {
    if (metric === 'avg_score') {
      const assessments = await base44.asServiceRole.entities.Assessment.filter({
        email: { $in: data.users }
      });
      const avgScore = assessments.length > 0
        ? assessments.reduce((sum, a) => sum + a.overall_pct, 0) / assessments.length
        : 0;
      deptData[dept].metric_value = Math.round(avgScore);
    } else {
      // Default metric value if not implemented
      deptData[dept].metric_value = 0;
    }
  }

  const sorted = Object.entries(deptData)
    .map(([dept, data]) => ({
      department: dept,
      value: data.metric_value !== undefined ? data.metric_value : 0,
      user_count: data.users.length
    }))
    .sort((a, b) => (b.value || 0) - (a.value || 0));

  return {
    message: `**Department Comparison (${metric}):**\n\n${sorted.map((d, i) => `${i + 1}. **${d.department}**: ${d.value}% (${d.user_count} users)`).join('\n')}`,
    comparison_data: sorted
  };
}
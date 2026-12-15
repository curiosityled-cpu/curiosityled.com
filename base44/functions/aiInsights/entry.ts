import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Dashboard insight narratives.
 *
 * The prompts live here, on the server: the browser names a task and supplies
 * the numbers it already has on screen, and can never send a prompt of its own.
 * That is what stops an authenticated user from turning the app into a free
 * LLM proxy and burning the workspace's integration credits.
 */

const TURN_SCHEMA_INSIGHTS = {
  type: 'object',
  properties: {
    insights: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          priority: { type: 'string' },
          action: { type: 'string' },
          actionable: { type: 'boolean' },
        },
        required: ['title', 'description', 'priority'],
      },
    },
  },
  required: ['insights'],
};

const num = (v: unknown, fallback = 0) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : fallback;
};
const text = (v: unknown, max = 200) => String(v ?? '').slice(0, max);

type Competencies = {
  dm?: number; si?: number; comm?: number; rm?: number; sm?: number; pm?: number;
};

function competencyLines(avg: Competencies) {
  return [
    `- Decision Making: ${num(avg.dm)}% (Industry target: 77%)`,
    `- Situational Intelligence: ${num(avg.si)}% (Industry target: 75%)`,
    `- Communication: ${num(avg.comm)}% (Industry target: 78%)`,
    `- Resource Management: ${num(avg.rm)}% (Industry target: 78%)`,
    `- Stakeholder Management: ${num(avg.sm)}% (Industry target: 79%)`,
    `- Performance Management: ${num(avg.pm)}% (Industry target: 76%)`,
  ].join('\n');
}

function managerEffectiveness(avg: Competencies) {
  return Math.round(
    num(avg.dm) * 0.35 + num(avg.si) * 0.3 + num(avg.comm) * 0.2 + num(avg.pm) * 0.15
  );
}

// Best-effort per-user budget so one account cannot drain the workspace.
const budget = new Map<string, number[]>();
function withinBudget(email: string) {
  const now = Date.now();
  const calls = (budget.get(email) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (calls.length >= 120) return false;
  calls.push(now);
  budget.set(email, calls);
  return true;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user?.email) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!withinBudget(user.email)) {
      return Response.json({ error: 'Too many requests — try again shortly.' }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const task = String(body.task || '');
    const input = body.input && typeof body.input === 'object' ? body.input : {};
    const llm = base44.asServiceRole.integrations.Core.InvokeLLM;

    switch (task) {
      case 'user_insights': {
        const assessment = input.assessment || {};
        const totalGoals = num(input.totalGoals);
        const completedGoals = num(input.completedGoals);
        const learningRate = num(input.learningRate);
        return Response.json(
          await llm({
            prompt: `Based on this leader's assessment data: ${JSON.stringify(assessment).slice(0, 4000)}, their goal progress (completed ${completedGoals} of ${totalGoals} goals), and their learning completion rate of ${learningRate}%, provide 3 specific, actionable insights for their development. Format as a JSON array of objects, where each object has 'title', 'description', 'priority' ('high', 'medium', or 'strength'), and 'actionable' (boolean).`,
            response_json_schema: TURN_SCHEMA_INSIGHTS,
          })
        );
      }

      case 'manager_insights': {
        const teamSize = num(input.teamSize);
        const atRiskCount = num(input.atRiskCount);
        return Response.json(
          await llm({
            prompt: `You are a leadership coach analyzing a team of ${teamSize} leaders. ${atRiskCount} members are at risk (score < 60%). The top performer is ${text(input.topPerformerName, 120) || 'N/A'} with a Situational Intelligence score of ${text(input.topPerformerScore, 12) || 'N/A'}%. The team's biggest collective development need is in ${text(input.biggestNeed, 80) || 'Communication'}. Based on this, provide 3 actionable team insights. Format as a JSON array of objects with 'title', 'description', 'priority' ('Urgent', 'Opportunity', 'High Priority'), and 'action' ('Assign Learning', 'Schedule 1:1s', 'Create Dev Plan').`,
            response_json_schema: TURN_SCHEMA_INSIGHTS,
          })
        );
      }

      case 'org_briefing': {
        const avg = (input.competencyAverages || {}) as Competencies;
        const m = (input.metrics || {}) as Record<string, unknown>;
        // The client's own operating context. Supplied by the organisation and
        // kept apart from the measurements: it may explain a figure, never
        // become one.
        const clientContext = typeof input.clientContext === 'string' ? input.clientContext.slice(0, 1000) : '';
        return Response.json(
          await llm({
            prompt: `You are a strategic HR advisor specializing in leadership development, with deep expertise in Decision Making (DM) and Situational Intelligence (SI) as primary drivers of Manager Effectiveness (ME).

Curiosity Led's mission is to improve DM and SI to drive Manager Effectiveness across all leadership levels. Write a 2-3 paragraph executive briefing for a CHRO/CPO audience, analyzing this organizational data specifically through the lens of DM, SI, and Manager Effectiveness.

Core Competency Scores (0-100%):
${competencyLines(avg)}

Manager Effectiveness Index (DM 35% + SI 30% + Comm 20% + PM 15%): ${managerEffectiveness(avg)}%
Overall Leadership Score: ${num(m.avgLeadershipScore)}% | Total Assessments: ${num(m.totalAssessments)}
At-Risk Leaders (below 60%): ${num(m.atRiskLeaders)} | High-Potential (above 85%): ${num(m.highPotentialLeaders)}

Goal Completion: ${num(m.goalCompletionRate)}% | Learning Completion: ${num(m.learningCompletionRate)}% | Journey Completion: ${num(m.journeyCompletionRate)}%
${clientContext ? `\nThe organisation supplied this operating context for itself. Use it to explain what the figures may mean. It is client-provided context, never a measured result and never evidence for a number:\n"${clientContext}"\n` : ''}
Focus your briefing on: (1) How DM and SI scores indicate current Manager Effectiveness health, (2) The most critical gap between current scores and industry benchmarks, (3) Strategic imperatives to elevate ME across leadership levels. Write in a professional, executive tone. Do not state or imply a figure that was not supplied above, and do not present a benchmark as this organisation's own result.`,
          })
        );
      }

      case 'org_insights': {
        const avg = (input.competencyAverages || {}) as Competencies;
        const m = (input.metrics || {}) as Record<string, unknown>;
        return Response.json(
          await llm({
            prompt: `You are a strategic HR advisor for Curiosity Led, a platform focused on improving Decision Making (DM) and Situational Intelligence (SI) to drive Manager Effectiveness (ME) across all leadership levels.

Analyze this organizational leadership data and identify 5 cross-functional insights that reveal correlations between DM, SI, and Manager Effectiveness outcomes. Prioritize insights that help a CHRO/CPO take targeted action to improve ME.

Core Competency Scores (0-100%, industry targets in brackets):
- Decision Making: ${num(avg.dm)}% [target: 77%]
- Situational Intelligence: ${num(avg.si)}% [target: 75%]
- Communication: ${num(avg.comm)}% [target: 78%]
- Resource Management: ${num(avg.rm)}% [target: 78%]
- Stakeholder Management: ${num(avg.sm)}% [target: 79%]
- Performance Management: ${num(avg.pm)}% [target: 76%]

Manager Effectiveness Index: ${managerEffectiveness(avg)}%
Overall Score: ${num(m.avgLeadershipScore)}% | At-Risk: ${num(m.atRiskLeaders)} | High-Potential: ${num(m.highPotentialLeaders)}
Goal Completion: ${num(m.goalCompletionRate)}% | Learning Completion: ${num(m.learningCompletionRate)}%

Focus insights on: DM/SI gaps vs. benchmarks, how these impact ME, which leadership levels need most attention, and what interventions will move the needle fastest.

Format as JSON: insights (array of {title, description, priority, targetDashboard, action}), risks (array of {title, description, severity, action, targetDashboard}), opportunities (array of {title, description, potential, action, targetDashboard}).`,
            response_json_schema: {
              type: 'object',
              properties: {
                insights: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      priority: { type: 'string' },
                      targetDashboard: { type: 'string' },
                      action: { type: 'string' },
                    },
                  },
                },
                risks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      severity: { type: 'string' },
                      action: { type: 'string' },
                      targetDashboard: { type: 'string' },
                    },
                  },
                },
                opportunities: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      potential: { type: 'string' },
                      action: { type: 'string' },
                      targetDashboard: { type: 'string' },
                    },
                  },
                },
              },
            },
          })
        );
      }

      case 'program_recommendations': {
        return Response.json(
          await llm({
            prompt: `You are an AI advisor for a leadership development platform. Generate specific, actionable recommendations for a Program Administrator based on this data:

Data Summary:
- Total Programs: ${num(input.programs)}
- Total Participants: ${num(input.participants)}
- At-Risk Participants: ${num(input.atRisk)}
- Stalled Goals: ${num(input.stalledGoals)}
- Overdue Learning Assignments: ${num(input.overdueLearning)}
- Low Engagement Programs: ${num(input.lowEngagement)}
- Average Journey Progress: ${num(input.avgJourneyProgress)}%
- Goal Completion Rate: ${num(input.goalCompletionRate)}%

Generate a JSON array of 4-6 specific recommendations. Each recommendation should have:
1. id: unique string
2. title: short action title (5-8 words)
3. description: specific, actionable description (1-2 sentences)
4. impact: "high" | "medium" | "low"
5. effort: "quick" | "moderate" | "significant"
6. category: "engagement" | "intervention" | "recognition" | "planning"
7. actionType: "send_nudge" | "schedule_checkin" | "assign_resource" | "review_goals" | "celebrate_wins" | "other"
8. targetCount: number of people/items this affects (use actual numbers from data)

Prioritize recommendations by impact. Be specific and reference actual numbers.`,
            response_json_schema: {
              type: 'object',
              properties: {
                recommendations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      title: { type: 'string' },
                      description: { type: 'string' },
                      impact: { type: 'string' },
                      effort: { type: 'string' },
                      category: { type: 'string' },
                      actionType: { type: 'string' },
                      targetCount: { type: 'number' },
                    },
                  },
                },
              },
            },
          })
        );
      }

      case 'program_health': {
        return Response.json(
          await llm({
            prompt: `You are an AI assistant for a leadership development platform. Generate a concise, actionable health summary for a Program Administrator.

Program Data:
- Programs: ${JSON.stringify(input.programSummaries || []).slice(0, 4000)}
- Journey Enrollments: ${JSON.stringify(input.enrollmentStats || {})}
- Goal Progress: ${JSON.stringify(input.goalStats || {})}
- At-Risk Learners: ${num(input.atRiskCount)}

Generate a JSON response with:
1. overall_health: "excellent" | "good" | "needs_attention" | "critical"
2. health_score: number 0-100
3. summary: 2-3 sentence executive summary
4. key_insights: array of 3-4 specific insights (each 1 sentence)
5. trends: array of objects with {metric: string, direction: "up" | "down" | "stable", description: string}
6. priority_focus: single most important area to focus on

Be specific and actionable. Reference actual numbers from the data.`,
            response_json_schema: {
              type: 'object',
              properties: {
                overall_health: { type: 'string' },
                health_score: { type: 'number' },
                summary: { type: 'string' },
                key_insights: { type: 'array', items: { type: 'string' } },
                trends: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      metric: { type: 'string' },
                      direction: { type: 'string' },
                      description: { type: 'string' },
                    },
                  },
                },
                priority_focus: { type: 'string' },
              },
            },
          })
        );
      }

      case 'leader_narrative': {
        const scores = (input.scores || {}) as Record<string, unknown>;
        return Response.json({
          narrative: await llm({
            prompt: `Write a personalized leadership narrative.

Leader: ${text(input.name, 120) || 'the leader'}
Role: ${text(input.role, 120) || 'leader'}
Sector: ${text(input.sector, 80) || 'corporate'}
Overall Leadership Index: ${num(scores.overall)}% (${text(scores.band, 40) || 'developing'})
Archetype: ${text(scores.archetype, 80) || 'not yet determined'}

Competency Scores (out of 100%):
- Situational Intelligence: ${num(scores.si)}%
- Decision Making: ${num(scores.dm)}%
- Communication: ${num(scores.comm)}%
- Resource Management: ${num(scores.rm)}%
- Stakeholder Management: ${num(scores.sm)}%
- Performance Management: ${num(scores.pm)}%

Top strengths: ${text(input.top2, 200)}
Development areas: ${text(input.bottom2, 200)}

Leadership Archetype Framework context:
- Scores 80–100% = Mastery (exemplary leadership in that competency)
- Scores 65–79% = Proficient (solid, reliable performance)
- Scores 50–64% = Developing (emerging capability, needs targeted growth)
- Scores below 50% = Awareness (foundational stage)

Write a warm, professional, personalized 2–3 sentence narrative that:
1. Acknowledges their overall standing and dominant leadership strengths
2. Identifies their primary development opportunity with an encouraging, growth-oriented framing
3. Connects their profile to practical leadership impact

Do NOT use bullet points. Write in flowing prose. Be specific to their actual scores and competencies.`,
          }),
        });
      }

      default:
        return Response.json({ error: 'Unknown task' }, { status: 400 });
    }
  } catch (error) {
    console.error('aiInsights failed:', error);
    return Response.json(
      { error: (error as Error)?.message || 'Insight generation failed' },
      { status: 500 }
    );
  }
}
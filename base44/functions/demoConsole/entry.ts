import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * demoConsole — the operator's read on the synthetic walkthrough tenants.
 *
 * Two jobs only: report what is actually stored per feature, and record which
 * card configuration a tenant is being demonstrated with. It never writes
 * feature data — that belongs to the tenant's own seeder — so a count on screen
 * can always be trusted as the database's answer rather than the console's
 * intention.
 *
 * Restricted to Platform Admins. Nothing here can reach a tenant that is not
 * marked synthetic, so a live customer is never touched.
 */

const DEMO_SLUGS = ['healthco', 'summit-freight-demo'];

// The allowlist of records the walkthrough depends on. Keeping it here rather
// than accepting entity names from the caller means this function can only ever
// count, never read arbitrary records.
const COUNTED_ENTITIES = [
  'DailyCheckIn', 'WeeklyCheckIn', 'CheckInLeaderNote', 'CheckInCustomQuestion', 'ManagerPulse',
  'Goal', 'KPI', 'OrgBusinessGoal', 'DecisionJournal', 'DelegationPlan',
  'Assessment', 'AssessmentSubmission', 'LeadershipProfileReport', 'CriticalRole',
  'SuccessorCandidacy', 'TalentPoolMembership', 'CareerPath',
  'Journey', 'JourneyEnrollment', 'Course', 'CourseProgress', 'LearningResource',
  'AssignedLearning', 'DevelopmentExperience', 'CoachingEngagement',
  'CustomerAccount', 'EmployeeAssignment', 'ICRoster', 'ManagerPortfolio',
  'InterventionRecord', 'WorkforceAssumption', 'RoleTaxonomy',
  'ReviewParticipant', 'MeetingRecord', 'PointTransaction', 'UserAchievement', 'Notification',
];

const PRESET_SHAPES = {
  full: { hidden_sections: [], default_scope: 'mine' },
  manager_essentials: { hidden_sections: ['scorecard', 'reflect'], default_scope: 'mine' },
  talent_lens: { hidden_sections: ['rhythm'], default_scope: 'mine' },
  team_first: { hidden_sections: ['scorecard'], default_scope: 'team' },
};

function isPlatformAdmin(user) {
  // The demonstration console belongs to the platform operator alone. A tenant
  // Super Administrator runs a customer organisation and must not reach it.
  return user?.app_role === 'Platform Admin';
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isPlatformAdmin(user)) {
      return Response.json({ error: 'Platform Admin access is required' }, { status: 403 });
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload?.action || 'overview');
    const svc = base44.asServiceRole;

    if (action === 'overview') {
      const clients = await svc.entities.Client.filter({ slug: { $in: DEMO_SLUGS } }, '-created_date', 20);
      if (clients.length === 0) {
        return Response.json({ tenants: [], error: 'No synthetic demo tenants were found' });
      }

      // Counts run in parallel against the service role: one count per entity is
      // a number, never a page of records.
      const counted = await Promise.all(
        COUNTED_ENTITIES.map(async (entity) => {
          const scoped = clients.length === 1;
          try {
            const query = scoped ? { client_id: clients[0].id } : {};
            const total = await svc.entities[entity].count(query);
            return [entity, total];
          } catch (_) {
            return [entity, null];
          }
        })
      );
      const totals = Object.fromEntries(counted);

      // When several tenants exist, a single unscoped count is not attributable
      // to one tenant, so each tenant is counted against its own client_id.
      const tenants = await Promise.all(
        clients.map(async (client) => {
          const counts = {};
          if (clients.length > 1) {
            const perTenant = await Promise.all(
              COUNTED_ENTITIES.map(async (entity) => {
                try {
                  return [entity, await svc.entities[entity].count({ client_id: client.id })];
                } catch (_) {
                  return [entity, null];
                }
              })
            );
            Object.assign(counts, Object.fromEntries(perTenant));
          } else {
            Object.assign(counts, totals);
          }

          const presets = await svc.entities.DemoPreset
            .filter({ client_id: client.id }, '-created_date', 1)
            .catch(() => []);

          return {
            id: client.id,
            name: client.name,
            slug: client.slug,
            package: client.package,
            status: client.status,
            seeded_at: client.updated_date || null,
            preset_key: presets[0]?.preset_key || 'full',
            counts,
          };
        })
      );

      return Response.json({ tenants });
    }

    if (action === 'set_preset') {
      const clientId = String(payload?.client_id || '').trim();
      const presetKey = String(payload?.preset_key || '').trim();
      if (!clientId || !PRESET_SHAPES[presetKey]) {
        return Response.json({ error: 'client_id and a known preset_key are required' }, { status: 400 });
      }

      const client = await svc.entities.Client.get(clientId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!client) return Response.json({ error: 'Tenant not found' }, { status: 404 });
      if (!DEMO_SLUGS.includes(client.slug)) {
        return Response.json({ error: 'Card configurations can only be set on a synthetic demo tenant' }, { status: 400 });
      }

      const shape = PRESET_SHAPES[presetKey];
      const existing = await svc.entities.DemoPreset.filter({ client_id: clientId }, '-created_date', 1);
      const body = {
        client_id: clientId,
        preset_key: presetKey,
        hidden_sections: shape.hidden_sections,
        default_scope: shape.default_scope,
        updated_by_email: user.email,
      };

      if (existing[0]) {
        await svc.entities.DemoPreset.update(existing[0].id, body);
      } else {
        await svc.entities.DemoPreset.create(body);
      }

      return Response.json({ ok: true, preset_key: presetKey });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
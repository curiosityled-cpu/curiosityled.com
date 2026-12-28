import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { FIRST_YEAR_JOURNEYS, activityDescription } from '../../shared/firstYearJourneyContent.ts';

/**
 * Seeds the three first-year manager journeys into the HealthCo and Summit Freight
 * demo tenants.
 *
 * The tenant is resolved here, from the client slug, never from the browser. A
 * journey is matched on client_id + title, so running this again updates the
 * existing record instead of creating a duplicate.
 *
 * A learning resource is only attached when a resource with that title actually
 * exists in the tenant. Nothing is invented: a missing resource is skipped and
 * reported back.
 */
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const appRole = user.data?.app_role;
    const isAdmin =
      user.role === 'admin' ||
      appRole === 'Platform Admin' ||
      appRole === 'Super Administrator';
    if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const slugs = [...new Set(FIRST_YEAR_JOURNEYS.map((j) => j.tenantSlug))];
    const clients = await base44.asServiceRole.entities.Client.filter({ slug: { $in: slugs } });
    const clientBySlug = Object.fromEntries((clients || []).map((c) => [c.slug, c]));

    const results = [];

    for (const definition of FIRST_YEAR_JOURNEYS) {
      const client = clientBySlug[definition.tenantSlug];
      if (!client) {
        results.push({ journey: definition.title, status: 'skipped', reason: 'tenant not found' });
        continue;
      }

      // Only real resources in this tenant can be attached to a step.
      const resourceRows = await base44.asServiceRole.entities.LearningResource.filter(
        { client_id: client.id },
        '-created_date',
        200
      );
      const resourceIdByTitle = Object.fromEntries(
        (resourceRows || []).filter((r) => r.title).map((r) => [r.title, r.id])
      );

      const experiences = [];
      const learningItems = [];
      const sections = [];
      const stepOrder = [];
      const usedResources = new Set();
      const missingResources = [];

      for (const milestone of definition.milestones) {
        const stepKeys = [];

        for (const activity of milestone.activities) {
          if (activity.kind === 'resource') {
            const resourceId = resourceIdByTitle[activity.resourceTitle];
            if (!resourceId) {
              missingResources.push(activity.resourceTitle);
              continue;
            }
            const key = `resource:${resourceId}`;
            if (!usedResources.has(resourceId)) {
              usedResources.add(resourceId);
              learningItems.push({
                resource_id: resourceId,
                title: activity.resourceTitle,
                provider: 'Curiosity Led',
                status: 'not_started',
              });
            }
            if (!stepKeys.includes(key)) stepKeys.push(key);
            continue;
          }

          const index = experiences.length;
          experiences.push({
            title: activity.title,
            type: activity.type,
            description: activityDescription(activity),
            provider_or_sponsor: activity.owner,
            status: 'planned',
            support_level: activity.support,
            ...(activity.dependency ? { dependency: activity.dependency } : {}),
          });
          stepKeys.push(`experience:${index}`);
        }

        sections.push({
          key: milestone.key,
          label: milestone.label,
          range: milestone.range,
          summary: milestone.summary,
          step_keys: stepKeys,
        });
        stepOrder.push(...stepKeys);
      }

      const payload = {
        title: definition.title,
        description: definition.description,
        client_id: client.id,
        author_email: user.email,
        last_modified_by: user.email,
        status: 'active',
        type: 'learning_path',
        in_content_library: true,
        template_category: definition.category,
        template_tags: ['first-year', 'onboarding', 'manager', 'journey-map'],
        estimated_duration_days: definition.estimatedDays,
        target_audiences: definition.audiences,
        experiences,
        learning_items: learningItems,
        signal_items: [],
        sections,
        step_order: stepOrder,
        completion_criteria: { completion_percentage_required: 100, require_all_mandatory: true },
      };

      const existing = await base44.asServiceRole.entities.Journey.filter(
        { client_id: client.id, title: definition.title },
        '-created_date',
        1
      );

      let saved;
      let status;
      if (existing && existing.length) {
        saved = await base44.asServiceRole.entities.Journey.update(existing[0].id, payload);
        status = 'updated';
      } else {
        saved = await base44.asServiceRole.entities.Journey.create(payload);
        status = 'created';
      }

      results.push({
        journey: definition.title,
        tenant: client.name,
        status,
        id: saved?.id,
        sections: sections.length,
        experiences: experiences.length,
        resources: learningItems.length,
        missingResources: [...new Set(missingResources)],
      });
    }

    return Response.json({ ok: true, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
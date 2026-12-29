import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  FIRST_YEAR_JOURNEYS,
  FIRST_WEEK_ENRICHMENT,
  activityDescription,
} from '../../shared/firstYearJourneyContent.ts';

/**
 * Seeds the three first-year manager journeys into the HealthCo and Summit Freight
 * demo tenants.
 *
 * The tenant is resolved here, from the client slug, never from the browser. A
 * journey is matched on client_id + title, so running this again updates the
 * existing record instead of creating a duplicate.
 *
 * A first week is a blend, so this also builds the content it points at: a short
 * Curiosity Led course, a guided conversation, a knowledge check, and the external
 * resources the manager reads elsewhere. Each of those is matched on client + title
 * for the same reason — a re-run updates rather than duplicates.
 *
 * Nothing is invented. A learning resource is only attached when a resource with
 * that title exists in the tenant; a missing one is skipped and reported back.
 */

const ENTRY_LEVEL =
  'Individual Contributor to First-Time Manager (entry-level leaders, frontline managers, new supervisors)';

/** Create or update one record, matched on the fields that identify it. */
async function upsert(entity, match, payload) {
  const rows = await entity.filter(match, '-created_date', 1);
  if (Array.isArray(rows) && rows.length) {
    return entity.update(rows[0].id, payload);
  }
  return entity.create(payload);
}

/**
 * The content a first week needs beyond its tasks. Returns the saved records, so
 * the journey can point at real ids rather than at titles.
 */
async function ensureFirstWeekMedia(base44, client, media) {
  const entities = base44.asServiceRole.entities;

  const external = {};
  for (const item of media.external || []) {
    external[item.key] = await upsert(
      entities.LearningResource,
      { client_id: client.id, title: item.title },
      {
        client_id: client.id,
        title: item.title,
        description: item.description,
        type: item.type,
        provider: item.provider,
        url: item.url,
        duration_string: item.duration,
        access: item.access || 'Free',
        leadership_level: ENTRY_LEVEL,
        tags: ['first-year', 'external-resource'],
        is_active: true,
      }
    );
  }

  // A course lesson is a learning resource in its own right, so the course player
  // renders it and records completion against it.
  const lessons = [];
  for (const lesson of media.course?.lessons || []) {
    lessons.push(
      await upsert(
        entities.LearningResource,
        { client_id: client.id, title: lesson.title },
        {
          client_id: client.id,
          title: lesson.title,
          description: lesson.summary || '',
          content: lesson.content,
          type: 'article',
          provider: 'Curiosity Led',
          duration_string: lesson.duration,
          leadership_level: ENTRY_LEVEL,
          tags: ['first-year', 'course-lesson'],
          is_active: true,
        }
      )
    );
  }

  const course = media.course
    ? await upsert(
        entities.Course,
        { client_id: client.id, title: media.course.title },
        {
          client_id: client.id,
          title: media.course.title,
          description: media.course.description,
          status: 'published',
          access_mode: 'open',
          pacing: 'self_paced',
          leadership_level: ENTRY_LEVEL,
          estimated_duration_minutes: media.course.estimatedMinutes,
          completion_rule: { type: 'all_lessons', minimum_count: 0 },
          tags: ['first-year', 'first-week', 'nurse-manager'],
          modules: [
            {
              id: 'week-one',
              title: media.course.moduleTitle || 'Week one',
              lessons: lessons.map((lesson, index) => ({
                id: `week-one-${index + 1}`,
                content_type: 'resource',
                reference_id: lesson.id,
                reference_title: lesson.title,
                title: lesson.title,
                gate: true,
              })),
            },
          ],
        }
      )
    : null;

  const module = media.module
    ? await upsert(
        entities.ConversationalLearningModule,
        { client_id: client.id, title: media.module.title },
        {
          client_id: client.id,
          title: media.module.title,
          description: media.module.description,
          status: 'published',
          module_key: media.module.moduleKey,
          version_number: 1,
          is_current_version: true,
          competencies: media.module.competencies || ['Situational Intelligence'],
          leadership_level: ENTRY_LEVEL,
          estimated_duration_minutes: media.module.durationMinutes,
          is_active: true,
          conversation_structure: (media.module.steps || []).map((step, index) => ({
            step_id: `step-${index + 1}`,
            ...step,
          })),
        }
      )
    : null;

  const signal = media.signal
    ? await upsert(
        entities.CustomAssessment,
        { client_id: client.id, title: media.signal.title },
        {
          client_id: client.id,
          title: media.signal.title,
          description: media.signal.description,
          type: 'knowledge_check',
          status: 'published',
          access_mode: 'open',
          passing_score_percentage: media.signal.passingScore ?? 70,
          config: { questions: media.signal.questions || [] },
        }
      )
    : null;

  return { external, course, module, signal };
}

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

      const media = FIRST_WEEK_ENRICHMENT[definition.key] || null;
      const ensured = media ? await ensureFirstWeekMedia(base44, client, media) : null;

      const experiences = [];
      const learningItems = [];
      const courseItems = [];
      const moduleItems = [];
      const signalItems = [];
      const sections = [];
      const stepOrder = [];
      const usedResources = new Set();
      const missingResources = [];

      for (const milestone of definition.milestones) {
        const stepKeys = [];

        for (const activity of milestone.activities) {
          if (activity.kind === 'course') {
            const course = ensured?.course;
            if (!course) {
              missingResources.push(`course:${activity.mediaKey}`);
              continue;
            }
            if (!courseItems.some((entry) => entry.course_id === course.id)) {
              courseItems.push({
                course_id: course.id,
                title: course.title,
                provider: 'Curiosity Led',
                status: 'not_started',
              });
            }
            const key = `course:${course.id}`;
            if (!stepKeys.includes(key)) stepKeys.push(key);
            continue;
          }

          if (activity.kind === 'module') {
            const module = ensured?.module;
            if (!module) {
              missingResources.push(`module:${activity.mediaKey}`);
              continue;
            }
            if (!moduleItems.some((entry) => entry.module_id === module.id)) {
              moduleItems.push({ module_id: module.id, title: module.title, status: 'not_started' });
            }
            const key = `module:${module.id}`;
            if (!stepKeys.includes(key)) stepKeys.push(key);
            continue;
          }

          if (activity.kind === 'signal') {
            const signal = ensured?.signal;
            if (!signal) {
              missingResources.push(`signal:${activity.mediaKey}`);
              continue;
            }
            if (!signalItems.some((entry) => entry.signal_id === signal.id)) {
              signalItems.push({
                signal_id: signal.id,
                entity_type: 'CustomAssessment',
                signal_type: 'knowledge_check',
                title: signal.title,
                status: 'not_started',
              });
            }
            const key = `signal:${signal.id}`;
            if (!stepKeys.includes(key)) stepKeys.push(key);
            continue;
          }

          if (activity.kind === 'external') {
            const resource = ensured?.external?.[activity.mediaKey];
            if (!resource) {
              missingResources.push(`external:${activity.mediaKey}`);
              continue;
            }
            if (!usedResources.has(resource.id)) {
              usedResources.add(resource.id);
              learningItems.push({
                resource_id: resource.id,
                title: resource.title,
                provider: resource.provider,
                url: resource.url,
                status: 'not_started',
              });
            }
            const key = `resource:${resource.id}`;
            if (!stepKeys.includes(key)) stepKeys.push(key);
            continue;
          }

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
        course_items: courseItems,
        module_items: moduleItems,
        signal_items: signalItems,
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
        courses: courseItems.length,
        modules: moduleItems.length,
        signals: signalItems.length,
        firstWeekSteps: sections.find((section) => section.key === 'week1')?.step_keys.length || 0,
        missingResources: [...new Set(missingResources)],
      });
    }

    return Response.json({ ok: true, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
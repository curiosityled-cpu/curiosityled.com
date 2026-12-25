import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * atreusJourney — a development journey proposed by Atreus, shaped by the person.
 *
 * Three movements, and the separation between them is the whole point:
 *
 *   generate   Atreus reads the goal (and any material supplied) and proposes a
 *              journey grounded in the tenant's own library. Nothing is created.
 *   patch      The person changes a step, removes one, or reschedules it. Still
 *              nothing is created.
 *   approve    Only now are the journey, the assignments, the offline
 *              commitments and the reminders written — once, and recorded so
 *              the person can see exactly what was applied.
 *
 * Grounding matters: the library the tenant actually owns is given to the model
 * as the first place to look, so a step can be marked as coming from the
 * library rather than invented. Anything Atreus makes up is labelled as its
 * own suggestion, and the person can see which is which.
 */

const MAX_GOAL = 2000;
const MAX_COMPONENTS = 18;

const JOURNEY_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'A short, human name for the journey.' },
    rationale: {
      type: 'string',
      description: 'Two or three sentences on why the journey is shaped this way, addressed to the person.',
    },
    target_competencies: {
      type: 'array',
      items: { type: 'string' },
      description: 'The capabilities this journey develops.',
    },
    components: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: [
              'resource', 'course', 'conversation', 'knowledge_check',
              'practice', 'offline_experience', 'reflection', 'assessment',
            ],
          },
          title: { type: 'string' },
          description: { type: 'string', description: 'What the person actually does.' },
          why: { type: 'string', description: 'Why this step earns its place in the journey.' },
          duration_minutes: { type: 'number' },
          week: { type: 'number', description: 'Which week of the journey this sits in, starting at 1.' },
          resource_id: {
            type: 'string',
            description: 'Set only when this step uses one of the library resources listed in the prompt.',
          },
          evidence_basis: {
            type: 'string',
            enum: ['library', 'supplied_source', 'ai_suggested'],
          },
          reminder: { type: 'boolean' },
        },
        required: ['kind', 'title', 'description', 'why', 'week', 'evidence_basis'],
      },
    },
  },
  required: ['title', 'rationale', 'components'],
};

/**
 * Only this app's own private uploads are ever read, and a file that already
 * sits on someone's personal record may only be read by that person — so a
 * caller cannot point the model at another person's document.
 */
const PRIVATE_UPLOAD = /^[A-Za-z0-9_-]+\/private\/[A-Za-z0-9_-]+\//;

async function canUseUpload(base44, fileUri, user) {
  if (!PRIVATE_UPLOAD.test(fileUri)) return false;
  if (String(user.app_role || user.data?.app_role || '') === 'Platform Admin') return true;

  const email = String(user.email || '').toLowerCase().trim();
  const owns = (row) =>
    String(row?.user_email || row?.created_by_email || '').toLowerCase().trim() === email;

  const [certs, external, reports] = await Promise.all([
    base44.asServiceRole.entities.Certification.filter({ document_uri: fileUri }).catch(() => []),
    base44.asServiceRole.entities.ExternalAssessmentResult.filter({ document_uri: fileUri }).catch(() => []),
    base44.asServiceRole.entities.ScheduledReport.filter({ last_file_uri: fileUri }).catch(() => []),
  ]);

  const referenced = [...(certs || []), ...(external || []), ...(reports || [])];
  // Nothing points at it yet, so it is the caller's own fresh upload.
  return referenced.every(owns);
}

function summariseLibrary(resources) {
  if (!resources.length) return 'The tenant library is empty.';
  return resources
    .slice(0, 40)
    .map((r) => `- id=${r.id} | ${r.title} | ${r.type} | ${r.duration_string || 'length unknown'} | ${(r.competencies || []).join(', ')}`)
    .join('\n');
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const clientId = user.data?.client_id;
    if (!clientId) {
      return Response.json({ error: 'Your account is not yet linked to an organisation' }, { status: 400 });
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload?.action || 'generate');

    // ── Propose a journey ──────────────────────────────────────────────────
    if (action === 'generate') {
      const goal = String(payload?.goal || '').trim().slice(0, MAX_GOAL);
      if (goal.length < 12) {
        return Response.json({ error: 'Tell Atreus a little more about what you want to get better at' }, { status: 400 });
      }

      const source = payload?.source && typeof payload.source === 'object' ? payload.source : null;
      const weeklyHours = Number(payload?.weekly_hours) || 2;

      const library = await base44.entities.LearningResource
        .filter({ client_id: clientId, is_active: true }, '-created_date', 60)
        .catch(() => []);

      // The server reads the supplied file, so the caller must be entitled to it.
      const suppliedUri = source?.kind === 'file' && source?.file_uri ? String(source.file_uri) : '';
      if (suppliedUri && !(await canUseUpload(base44, suppliedUri, user))) {
        return Response.json({ error: 'That file is not one you can use here' }, { status: 403 });
      }
      const fileUrls = suppliedUri ? [suppliedUri] : undefined;

      const prompt = `You are Atreus, designing a development journey for one person at work.

WHAT THEY SAID THEY WANT
"${goal}"

TIME THEY CAN REALISTICALLY GIVE
About ${weeklyHours} hours a week. Build a journey of four to eight weeks, never more than ${MAX_COMPONENTS} steps, and never more than four steps in one week. Respect the time budget: a step should be something a working person can actually finish.

${source ? `MATERIAL THEY SUPPLIED\nThe person gave you this to work from: ${source.kind === 'link' ? source.url : source.name || 'an uploaded file'}.\nRead it if it is attached. Build the journey around the concepts it actually contains, and mark those steps as evidence_basis "supplied_source".` : 'They supplied no material, so work from the goal alone.'}

THEIR ORGANISATION'S OWN LIBRARY (prefer these over inventing content)
${summariseLibrary(library)}
When a step uses one of these, set resource_id to its exact id and evidence_basis to "library". Never invent a resource id.

HOW TO SHAPE IT
Mix the modes to fit the learning: a concept is often best as a short read or a conversation; a skill needs practice and a knowledge check; something relational needs an offline experience with a real person; anything hard to sit with needs reflection. Do not make every step the same kind.
Order it so the person builds on what came before, and give every step a week number.
For each step, "why" must explain what it changes for them, not restate the title.
Use "conversation" for conversational learning (a guided back-and-forth with Atreus on the topic), "practice" for trying something in the flow of work, "offline_experience" for something that happens away from the screen with other people, and "knowledge_check" or "assessment" for checking understanding.
Set reminder true only for steps where a nudge genuinely helps (a deadline, a scheduled conversation, an offline commitment).
Write in plain, warm language. No corporate filler.`;

      const proposed = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: JOURNEY_SCHEMA,
        file_urls: fileUrls,
      });

      const raw = Array.isArray(proposed?.components) ? proposed.components.slice(0, MAX_COMPONENTS) : [];
      if (raw.length === 0) {
        return Response.json({ error: 'Atreus could not build a journey from that. Try describing the skill differently.' }, { status: 502 });
      }

      // A resource id the model invented would point at nothing, so any id not
      // in the tenant's own library is dropped and the step is relabelled as a
      // suggestion rather than a library item.
      const libraryById = new Map(library.map((r) => [r.id, r]));
      const components = raw.map((c, index) => {
        const known = c.resource_id && libraryById.has(c.resource_id);
        const resource = known ? libraryById.get(c.resource_id) : null;
        return {
          id: `step-${index + 1}`,
          order: index + 1,
          kind: c.kind || 'resource',
          title: String(c.title || 'Untitled step').slice(0, 200),
          description: String(c.description || '').slice(0, 1200),
          why: String(c.why || '').slice(0, 800),
          duration_minutes: Number(c.duration_minutes) || 30,
          week: Number(c.week) || Math.min(8, Math.floor(index / 2) + 1),
          resource_id: resource ? resource.id : undefined,
          url: resource?.url || undefined,
          evidence_basis: resource ? 'library' : (c.evidence_basis === 'supplied_source' ? 'supplied_source' : 'ai_suggested'),
          reminder: c.reminder === true,
          removed: false,
          edited: false,
        };
      });

      const sourceRefs = source
        ? [{
            kind: source.kind === 'file' ? 'file' : 'link',
            name: source.name || undefined,
            file_uri: source.file_uri || undefined,
            url: source.url || undefined,
          }]
        : [{ kind: 'note', note: 'Started from a conversation with Atreus' }];

      const draft = await base44.entities.JourneyDraft.create({
        client_id: clientId,
        user_email: user.email,
        title: String(proposed.title || 'A development journey').slice(0, 200),
        goal,
        source_type: source?.kind === 'file' ? 'uploaded_resource' : source?.kind === 'link' ? 'link' : 'conversation',
        source_refs: sourceRefs,
        rationale: String(proposed.rationale || '').slice(0, 3000),
        components,
        status: 'draft',
      });

      return Response.json({ draft, library_matched: components.filter((c) => c.evidence_basis === 'library').length });
    }

    // ── Change one step ────────────────────────────────────────────────────
    if (action === 'patch_component') {
      const draftId = String(payload?.draft_id || '');
      const componentId = String(payload?.component_id || '');
      const changes = payload?.changes && typeof payload.changes === 'object' ? payload.changes : {};
      if (!draftId || !componentId) {
        return Response.json({ error: 'draft_id and component_id are required' }, { status: 400 });
      }

      const draft = await base44.entities.JourneyDraft.get(draftId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!draft) return Response.json({ error: 'Draft not found' }, { status: 404 });
      if (draft.user_email !== user.email) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (draft.status !== 'draft') {
        return Response.json({ error: 'This journey has already been approved and can no longer be edited here' }, { status: 409 });
      }

      const allowed = ['title', 'description', 'why', 'duration_minutes', 'week', 'reminder', 'removed', 'scheduled_date', 'kind'];
      const components = (draft.components || []).map((c) => {
        if (c.id !== componentId) return c;
        const next = { ...c, edited: true };
        allowed.forEach((key) => {
          if (changes[key] !== undefined) next[key] = changes[key];
        });
        return next;
      });

      const updated = await base44.entities.JourneyDraft.update(draftId, { components });
      return Response.json({ draft: updated });
    }

    // ── Discard ────────────────────────────────────────────────────────────
    if (action === 'discard') {
      const draftId = String(payload?.draft_id || '');
      const draft = await base44.entities.JourneyDraft.get(draftId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!draft) return Response.json({ error: 'Draft not found' }, { status: 404 });
      if (draft.user_email !== user.email) return Response.json({ error: 'Forbidden' }, { status: 403 });
      await base44.entities.JourneyDraft.update(draftId, { status: 'discarded' });
      return Response.json({ ok: true });
    }

    // ── Approve, and only now write anything ───────────────────────────────
    if (action === 'approve') {
      const draftId = String(payload?.draft_id || '');
      const draft = await base44.entities.JourneyDraft.get(draftId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!draft) return Response.json({ error: 'Draft not found' }, { status: 404 });
      if (draft.user_email !== user.email) return Response.json({ error: 'Forbidden' }, { status: 403 });

      // Approving twice must not create two journeys.
      if (draft.status === 'approved') {
        return Response.json({ already_delivered: true, applied_summary: draft.applied_summary, journey_id: draft.journey_id });
      }

      const steps = (draft.components || []).filter((c) => !c.removed);
      if (steps.length === 0) {
        return Response.json({ error: 'There is nothing left in this journey to approve' }, { status: 400 });
      }

      const library = await base44.entities.LearningResource
        .filter({ client_id: clientId }, '-created_date', 60)
        .catch(() => []);
      const libraryById = new Map(library.map((r) => [r.id, r]));

      const resourceSteps = steps.filter((s) => s.resource_id && libraryById.has(s.resource_id));
      const offlineSteps = steps.filter((s) => s.kind === 'offline_experience');
      const weeks = Math.max(...steps.map((s) => Number(s.week) || 1), 1);

      const journey = await base44.entities.Journey.create({
        client_id: clientId,
        title: draft.title,
        description: `${draft.goal}\n\n${draft.rationale || ''}`.slice(0, 4000),
        author_email: user.email,
        status: 'active',
        type: 'learning_path',
        template_category: 'custom',
        template_tags: ['atreus-built'],
        estimated_duration_days: weeks * 7,
        learning_items: resourceSteps.map((s) => {
          const resource = libraryById.get(s.resource_id);
          return {
            resource_id: s.resource_id,
            title: s.title,
            provider: resource?.provider || 'Library',
            url: resource?.url || undefined,
            status: 'not_started',
          };
        }),
        experiences: offlineSteps.map((s) => ({
          title: s.title,
          type: 'stretch_project',
          description: s.description,
          status: 'planned',
          start_date: s.scheduled_date || undefined,
        })),
        step_order: steps.map((s) => (s.resource_id ? `resource:${s.resource_id}` : null)).filter(Boolean),
        assigned_to_emails: [user.email],
        target_date: undefined,
        points_value: 60,
      });

      const enrollment = await base44.entities.JourneyEnrollment.create({
        journey_id: journey.id,
        user_email: user.email,
        client_id: clientId,
        enrolled_date: new Date().toISOString().slice(0, 10),
        enrolled_by: user.email,
        status: 'in_progress',
        completion_percentage: 0,
        started_date: new Date().toISOString().slice(0, 10),
      });

      // What approving actually commits to, per step.
      const assigned = [];
      const experiences = [];
      const reminders = [];

      for (const step of steps) {
        if (['resource', 'course', 'conversation', 'knowledge_check', 'assessment'].includes(step.kind)) {
          assigned.push({
            client_id: clientId,
            user_email: user.email,
            learning_resource_id: step.resource_id || undefined,
            assigned_by: user.email,
            title: step.title,
            description: step.description,
            priority: step.week <= 2 ? 'high' : 'medium',
            due_date: step.scheduled_date || undefined,
            status: 'not_started',
            points_value: 10,
            metadata: { journey_draft_id: draft.id, journey_id: journey.id, kind: step.kind },
          });
        }

        if (step.kind === 'offline_experience') {
          experiences.push({
            user_email: user.email,
            client_id: clientId,
            title: step.title,
            description: step.description,
            type: 'stretch_project',
            status: 'planned',
            start_date: step.scheduled_date || undefined,
            competencies: [],
            planned_month: (step.scheduled_date || new Date().toISOString().slice(0, 10)).slice(0, 7),
            provider_or_sponsor: 'Committed through Atreus',
          });
        }

        if (step.reminder) {
          reminders.push({
            client_id: clientId,
            user_email: user.email,
            type: 'reminder',
            title: `Reminder: ${step.title}`,
            message: step.description || 'A step in your development journey.',
            scheduled_for: step.scheduled_date || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
            status: 'pending',
            is_read: false,
            priority: 'low',
            related_entity_type: 'Journey',
            related_entity_id: journey.id,
            action_url: `/journey/${journey.id}`,
          });
        }
      }

      const [assignedRows, experienceRows, reminderRows] = await Promise.all([
        assigned.length ? base44.entities.AssignedLearning.bulkCreate(assigned) : Promise.resolve([]),
        experiences.length ? base44.entities.DevelopmentExperience.bulkCreate(experiences) : Promise.resolve([]),
        reminders.length ? base44.entities.Notification.bulkCreate(reminders) : Promise.resolve([]),
      ]);

      const applied = {
        journey_id: journey.id,
        journey_title: journey.title,
        enrollment_id: enrollment.id,
        steps_committed: steps.length,
        steps_removed: (draft.components || []).filter((c) => c.removed).length,
        assigned_learning: assignedRows.length,
        offline_commitments: experienceRows.length,
        reminders_scheduled: reminderRows.length,
        applied_at: new Date().toISOString(),
      };

      await base44.entities.JourneyDraft.update(draftId, {
        status: 'approved',
        approved_at: applied.applied_at,
        applied_summary: applied,
        journey_id: journey.id,
      });

      return Response.json({ applied_summary: applied, journey_id: journey.id });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
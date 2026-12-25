import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { AI_TASKS, buildAiPrompt } from '../../shared/aiTasks.ts';

/**
 * The app's only path to the AI integration.
 *
 * Every AI call in the product goes through here so that:
 *  - it requires a signed-in person (no anonymous or scripted burn of credits);
 *  - the instructions come from the server-side task registry, not the browser;
 *  - each person has a daily allowance, so one account cannot drain the app's
 *    integration credits;
 *  - the model is pinned to the cheapest default.
 */

const DAILY_LIMIT = 250;

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { task, data, schema } = await req.json().catch(() => ({}));
    if (!task || !AI_TASKS[task]) {
      return Response.json({ error: 'Unknown AI task' }, { status: 400 });
    }

    const day = new Date().toISOString().slice(0, 10);
    const page = await base44.asServiceRole.entities.AiUsageDaily.filter(
      { user_email: user.email, day },
      { limit: 1 }
    );
    const record = page?.items?.[0] || null;
    const used = record?.count || 0;

    if (used >= DAILY_LIMIT) {
      return Response.json(
        { error: `You've reached today's limit of ${DAILY_LIMIT} AI requests. It resets tomorrow.` },
        { status: 429 }
      );
    }

    // A "generic" task carries its own prompt. It may ask for web context, but it
    // never forwards a caller-supplied file address: a private file path is not
    // proof that the caller is allowed to read that file.
    const options = task === 'generic' && data?.add_context_from_internet
      ? { add_context_from_internet: true }
      : {};

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: buildAiPrompt(task, data),
      ...options,
      ...(schema ? { response_json_schema: schema } : {}),
    });

    if (record) {
      await base44.asServiceRole.entities.AiUsageDaily.update(record.id, { count: used + 1 });
    } else {
      await base44.asServiceRole.entities.AiUsageDaily.create({ user_email: user.email, day, count: 1 });
    }

    return Response.json({ result });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { base44 } from "@/api/base44Client";

/**
 * Runs one of the app's AI tasks.
 *
 * The prompt lives on the server (base44/shared/aiTasks.ts); this helper only
 * names the task and supplies its data. AI never runs from the browser directly,
 * so the app's integration credits are only spent behind a signed-in person and
 * the per-person daily allowance.
 *
 * @param {string} task   id from the server-side task registry
 * @param {object} data   the data the task works on
 * @param {object} schema optional JSON schema for the response
 */
export async function runAiTask(task, data = {}, schema = null) {
  // A screen may hand over the whole request object instead of (task, data, schema).
  if (task && typeof task === 'object') {
    const { prompt, response_json_schema, ...rest } = task;
    data = { prompt, ...rest };
    schema = response_json_schema ?? null;
    task = 'generic';
  }

  const response = await base44.functions.invoke('aiAssist', { task, data, schema });
  const body = response?.data;
  if (body?.error) throw new Error(body.error);
  return body?.result;
}
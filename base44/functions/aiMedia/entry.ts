import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Generated media — course thumbnails and walkthrough narration.
 *
 * Both run server-side so the browser cannot call the image or speech models
 * directly: the caller names a task and supplies bounded text, never a prompt
 * or a voice. Signed-in users only, which keeps the models out of reach of
 * anonymous visitors.
 */

const MAX_DESCRIPTION = 300;
const MAX_NARRATION = 600;

const budget = new Map<string, number[]>();
function withinBudget(email: string, limit: number) {
  const now = Date.now();
  const calls = (budget.get(email) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (calls.length >= limit) return false;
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

    const body = await req.json().catch(() => ({}));
    const task = String(body.task || '');
    const input = body.input && typeof body.input === 'object' ? body.input : {};
    const core = base44.asServiceRole.integrations.Core;

    switch (task) {
      case 'course_thumbnail': {
        if (!withinBudget(user.email, 30)) {
          return Response.json({ error: 'Too many images — try again shortly.' }, { status: 429 });
        }
        const description = String(input.description || '').trim().slice(0, MAX_DESCRIPTION);
        if (!description) {
          return Response.json({ error: 'A description is required' }, { status: 400 });
        }
        const { url } = await core.GenerateImage({
          prompt: `Course thumbnail image. ${description}. Clean, professional, wide landscape composition suitable for a course card.`,
        });
        return Response.json({ url });
      }

      case 'narration': {
        if (!withinBudget(user.email, 150)) {
          return Response.json({ error: 'Too many narration requests.' }, { status: 429 });
        }
        const line = String(input.text || '').trim().slice(0, MAX_NARRATION);
        if (!line) {
          return Response.json({ error: 'Text is required' }, { status: 400 });
        }
        const { url } = await core.GenerateSpeech({
          text: line,
          voice: 'river',
          language_code: 'en',
        });
        return Response.json({ url });
      }

      default:
        return Response.json({ error: 'Unknown task' }, { status: 400 });
    }
  } catch (error) {
    console.error('aiMedia failed:', error);
    return Response.json(
      { error: (error as Error)?.message || 'Media generation failed' },
      { status: 500 }
    );
  }
}
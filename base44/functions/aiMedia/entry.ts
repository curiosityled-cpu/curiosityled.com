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
// A spoken Atreus reply is a paragraph or two, not a document. The cap keeps a
// single request cheap and keeps the wait short enough to feel like speech
// rather than a download.
const MAX_SPOKEN = 1200;

// The voices a person may choose from. Naming them here means the browser can
// only ever ask for a voice that exists — it never supplies a raw model string.
const ATREUS_VOICES = ['river', 'honey', 'sunny', 'storm', 'spark'];

// The product name is spoken, never spelled: read straight off the page the
// speech model flattens "Atreus" into a single syllable, so every line sent to
// the voice carries the phonetic spelling instead. Text on screen is untouched.
const SPOKEN_NAME = /\bAtreus('s|’s)?\b/g;
function spokenName(text: string) {
  return text.replace(SPOKEN_NAME, (_match, possessive) =>
    possessive ? 'Ah-tray-us’s' : 'Ah-tray-us'
  );
}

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
        // The walkthrough is narrated in Honey — the warm female voice the
        // public demo was written for.
        const { url } = await core.GenerateSpeech({
          text: spokenName(line),
          voice: 'honey',
          language_code: 'en',
        });
        return Response.json({ url });
      }

      case 'atreus_voice': {
        // A user asking Atreus to read a reply out loud. The voice is chosen from
        // the catalogue above, never passed through, and the text is bounded.
        if (!withinBudget(user.email, 200)) {
          return Response.json({ error: 'Too many spoken replies — try again shortly.' }, { status: 429 });
        }
        const spoken = String(input.text || '').trim().slice(0, MAX_SPOKEN);
        if (!spoken) {
          return Response.json({ error: 'Text is required' }, { status: 400 });
        }
        // Storm — the male voice Atreus speaks in unless the person picks another.
        const voice = ATREUS_VOICES.includes(String(input.voice)) ? String(input.voice) : 'storm';
        const { url } = await core.GenerateSpeech({
          text: spokenName(spoken),
          voice,
          language_code: 'en',
        });
        return Response.json({ url, voice });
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
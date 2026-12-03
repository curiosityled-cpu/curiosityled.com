import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import OpenAI from 'npm:openai';

/**
 * Narration for the public /explore walkthrough.
 *
 * Deliberately callable without a login: the demo is a marketing page and the
 * visitor has no account. Nothing is read from or written to the app's data —
 * the function turns one line of copy into one MP3 and returns its URL.
 *
 * The gateway model is chosen for its American voices; the Core presets read
 * British, which is the wrong accent for this audience.
 */

const MAX_CHARS = 700;

const DELIVERY =
  'Read as a warm, confident American product guide: conversational and unhurried, with natural pauses. Never announcer-like, never salesy.';

export default async function (req: Request): Promise<Response> {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const raw = typeof body?.text === 'string' ? body.text : '';
    const text = raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    if (!text) return Response.json({ error: 'text is required' }, { status: 400 });
    if (text.length > MAX_CHARS) return Response.json({ error: 'text is too long' }, { status: 400 });

    const base44 = createClientFromRequest(req);
    const { baseURL, token, headers } = base44.asServiceRole.aiGateway.connection();
    const client = new OpenAI({ baseURL, apiKey: token, defaultHeaders: headers, maxRetries: 0 });

    const audio = await client.audio.speech.create({
      model: 'gpt_4o_mini_tts',
      voice: 'nova',
      input: text,
      instructions: DELIVERY,
      response_format: 'mp3',
    });

    const file = new File([await audio.arrayBuffer()], 'demo-narration.mp3', { type: 'audio/mpeg' });
    const { file_uri } = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file });
    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri,
      expires_in: 3600,
    });

    return Response.json({ file_uri, signed_url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
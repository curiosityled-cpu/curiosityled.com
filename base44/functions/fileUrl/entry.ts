import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Creates a short-lived signed link to a private file the app owns.
 *
 * The storage integration is server-only, so the browser asks here instead of
 * calling it directly. Only files under this app's private storage are accepted,
 * so the endpoint cannot be used to mint links for anything else.
 */
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { file_uri, expires_in } = await req.json().catch(() => ({}));
    if (!file_uri || typeof file_uri !== 'string' || !file_uri.startsWith('private/')) {
      return Response.json({ error: 'Not a private file of this app' }, { status: 400 });
    }

    const ttl = Math.min(Math.max(Number(expires_in) || 300, 60), 3600);

    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri,
      expires_in: ttl,
    });

    return Response.json({ signed_url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
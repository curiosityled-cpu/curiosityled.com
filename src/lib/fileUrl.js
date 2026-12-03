import { base44 } from "@/api/base44Client";

/**
 * A short-lived link to a private file the app owns.
 *
 * Signing happens on the server, so the browser never holds the storage
 * integration. Use the returned URL immediately: it expires.
 */
export async function getFileUrl(file_uri, expires_in = 300) {
  if (!file_uri) return null;
  const response = await base44.functions.invoke('fileUrl', { file_uri, expires_in });
  const body = response?.data;
  if (body?.error) throw new Error(body.error);
  return body?.signed_url || null;
}
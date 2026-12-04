import { getResourceFileUri, resolveResourceFileUrl } from "@/lib/resourceFile";

/**
 * Only web links may be opened from stored content. A `javascript:`, `data:` or
 * `blob:` URL saved in a record would otherwise run inside the app's own origin
 * the moment a colleague clicked it.
 */
export function safeExternalUrl(value) {
  if (!value || typeof value !== "string") return null;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

/**
 * Opens a learning resource: external URL when it has one, otherwise its
 * attached file (private files are reached through a short-lived signed URL).
 */
export async function openResource(resource) {
  if (!resource) return false;
  if (resource.url) {
    const url = safeExternalUrl(resource.url);
    if (!url) return false;
    window.open(url, "_blank", "noopener");
    return true;
  }
  if (!getResourceFileUri(resource)) return false;
  const url = safeExternalUrl(await resolveResourceFileUrl(resource));
  if (!url) return false;
  window.open(url, "_blank", "noopener");
  return true;
}
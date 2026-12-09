/**
 * Tenant credentials — the one place a client's outside-system API key is
 * handled.
 *
 * Two rules decide everything here:
 *
 *   1. A credential belongs to exactly one client. It is written, read and used
 *      only against that client's `client_id`, which is resolved from the
 *      authenticated user on the server — never from request input.
 *   2. A credential never leaves the server. It is encrypted before it is
 *      stored, decrypted only inside a function that is about to call the
 *      provider, and never returned, logged or exported.
 *
 * The encryption key is derived from an app secret, so a database export alone
 * does not yield a usable key. `TENANT_CREDENTIAL_KEY` is preferred;
 * `INTERNAL_FUNCTION_SECRET` is the fallback so an app that already runs keeps
 * working without a new secret.
 */
import { secrets } from "base44:runtime";

const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

export const TENANT_ADMIN_ROLES = [
  "Admin Level 1",
  "Admin Level 2",
  "Super Administrator",
  "Platform Admin",
];

export function readAppRole(user: any) {
  return user?.app_role || user?.data?.app_role || user?.role || null;
}

/** Who may configure, sync or disconnect a client's integration. */
export function isTenantAdmin(user: any) {
  return TENANT_ADMIN_ROLES.includes(readAppRole(user) || "");
}

function secretValue(name: string): string | null {
  try {
    const value = secrets.get(name);
    return value ? String(value) : null;
  } catch {
    return null;
  }
}

async function encryptionKey() {
  const material =
    secretValue("TENANT_CREDENTIAL_KEY") || secretValue("INTERNAL_FUNCTION_SECRET");
  if (!material) throw new Error("CREDENTIAL_ENCRYPTION_UNAVAILABLE");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    ENCODER.encode(`curiosity-led:tenant-credential:v1:${material}`)
  );
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function fromBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function encryptSecret(plain: string) {
  const key = await encryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    ENCODER.encode(plain)
  );
  return {
    ciphertext: toBase64(new Uint8Array(cipher)),
    iv: toBase64(iv),
  };
}

export async function decryptSecret(ciphertext: string, iv: string) {
  if (!ciphertext || !iv) throw new Error("CREDENTIAL_MISSING");
  const key = await encryptionKey();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext)
  );
  return DECODER.decode(plain);
}

/** The last four characters only — enough to recognise a key, never enough to use it. */
export function credentialHint(plain: string) {
  const trimmed = String(plain || "").trim();
  if (trimmed.length < 4) return "••••";
  return `•••• ${trimmed.slice(-4)}`;
}

export function rowsOf(result: any): any[] {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

/** This client's connection to one integration, or null. */
export async function findConnection(base44: any, clientId: string, integrationKey: string) {
  if (!clientId || !integrationKey) return null;
  const found = await base44.asServiceRole.entities.TenantIntegrationConnection.filter(
    { client_id: clientId, integration_key: integrationKey },
    { sort: "-updated_date", limit: 1 }
  ).catch(() => []);
  return rowsOf(found)[0] || null;
}

/** The decrypted credential for a stored connection, inside the server only. */
export async function connectionCredential(connection: any) {
  if (!connection?.credential_ciphertext || !connection?.credential_iv) {
    throw new Error("CREDENTIAL_MISSING");
  }
  return decryptSecret(connection.credential_ciphertext, connection.credential_iv);
}

/** A message safe to show an administrator: never echoes a credential. */
export function safeMessage(error: any) {
  const raw = String(error?.message || error || "Unknown error");
  return raw.replace(/(key|token|secret)[=:\s]+[A-Za-z0-9._\-]+/gi, "$1 [redacted]").slice(0, 400);
}
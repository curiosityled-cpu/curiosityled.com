/**
 * Validates a URL to prevent Server-Side Request Forgery (SSRF).
 * Only http/https schemes are allowed; internal/private hosts are blocked.
 * Reused across backend functions that fetch attacker-supplied URLs.
 */
export function validateExternalUrl(fileUrl: string): { valid: boolean; error?: string } {
  try {
    const parsed = new URL(fileUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Only http/https URLs are allowed' };
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, ''); // strip IPv6 brackets

    // Block internal hostnames
    if (host === 'localhost' || host === '0.0.0.0' || host === '::1' ||
        host === '169.254.169.254' ||
        host.endsWith('.internal') || host.endsWith('.local')) {
      return { valid: false, error: 'Internal hosts are not allowed' };
    }

    // Block IPv6 loopback, ULA (fc00::/7), link-local (fe80::/10)
    if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') ||
        host.startsWith('fe80:') || host.startsWith('fec0:')) {
      return { valid: false, error: 'Internal IPv6 addresses are not allowed' };
    }

    // Block integer-encoded IPs (e.g., 2130706433 = 127.0.0.1)
    const pureInt = host.match(/^\d+$/);
    if (pureInt) {
      const num = Number(host);
      const a = (num >>> 24) & 0xff;
      const b = (num >>> 16) & 0xff;
      if (a === 127 || a === 10 || a === 0 || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
          (a === 100 && b >= 64 && b <= 127)) {
        return { valid: false, error: 'Private or internal IP addresses are not allowed' };
      }
    }

    // Block hex-encoded IPs (e.g., 0x7f000001 = 127.0.0.1)
    const hexIp = host.match(/^0x([0-9a-f]+)$/i);
    if (hexIp) {
      const num = parseInt(hexIp[1], 16);
      const a = (num >>> 24) & 0xff;
      const b = (num >>> 16) & 0xff;
      if (a === 127 || a === 10 || a === 0 || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
          (a === 100 && b >= 64 && b <= 127)) {
        return { valid: false, error: 'Private or internal IP addresses are not allowed' };
      }
    }

    // Standard dotted-decimal IPv4 check (including CGNAT 100.64.0.0/10)
    const ip = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ip) {
      const [a, b] = [Number(ip[1]), Number(ip[2])];
      if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
          (a === 100 && b >= 64 && b <= 127)) {
        return { valid: false, error: 'Private or internal IP addresses are not allowed' };
      }
    }
    return { valid: true };
  } catch (e) {
    return { valid: false, error: `Invalid URL: ${e.message}` };
  }
}

/**
 * Constant-time string comparison to prevent timing attacks on shared secrets.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * True for an IPv4/IPv6 address in a loopback, private, link-local, CGNAT,
 * multicast, reserved or cloud-metadata range.
 */
function isInternalAddress(address: string): boolean {
  const value = String(address || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!value) return false;

  if (value.includes(':')) {
    if (value === '::1' || value === '::') return true;
    const mapped = value.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
    if (mapped) return isInternalAddress(mapped[1]);
    if (/^f[cd]/.test(value)) return true; // fc00::/7 unique local
    if (/^fe[89abcdef]/.test(value)) return true; // link-local and site-local
    return false;
  }

  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return false;
  }
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local incl. cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true; // multicast and reserved
  return false;
}

/**
 * validateExternalUrl plus DNS resolution.
 *
 * The synchronous check only inspects the hostname as written, so a name such as
 * `169.254.169.254.nip.io` — or any attacker-controlled record pointing at a
 * private range — passed it and the fetch then went to an internal service.
 * This resolves the name first and refuses it when any answer is internal.
 * Use this (not the synchronous helper) at every outbound fetch sink.
 */
export async function validateExternalUrlResolved(
  url: string
): Promise<{ valid: boolean; error?: string }> {
  const base = validateExternalUrl(url);
  if (!base.valid) return base;

  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, '');
  } catch {
    return { valid: false, error: 'Invalid URL' };
  }

  // A literal address was already inspected by the synchronous check.
  const isLiteral = /^[0-9.]+$/.test(host) || host.includes(':') || /^0x/i.test(host);
  if (isLiteral) return base;

  try {
    const [v4, v6] = await Promise.all([
      Deno.resolveDns(host, 'A').catch(() => [] as string[]),
      Deno.resolveDns(host, 'AAAA').catch(() => [] as string[]),
    ]);
    const answers = [...(v4 || []), ...(v6 || [])];
    // A name with no address record cannot reach anything; let the fetch fail.
    if (!answers.length) return base;
    if (answers.some((address) => isInternalAddress(address))) {
      return { valid: false, error: 'Host resolves to an internal address' };
    }
    return base;
  } catch {
    // Resolution unavailable: refuse rather than fetch an unverified host.
    return { valid: false, error: 'Could not verify the host address' };
  }
}

/**
 * Validates that the request carries the INTERNAL_FUNCTION_SECRET,
 * used for automation-to-automation and system-to-function calls.
 */
export function isInternalCall(req: Request): boolean {
  const secret = Deno.env.get('INTERNAL_FUNCTION_SECRET');
  if (!secret) return false;
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7);
  return constantTimeEqual(token, secret);
}
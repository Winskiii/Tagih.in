const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_TOKEN_RE = /^[A-Za-z0-9_-]{12,128}$/;

/**
 * Strict UUID check for route params and IDs before touching Postgres.
 */
export function isValidUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return UUID_RE.test(value.trim());
}

/**
 * Strict public invoice token validation (base64url / demo tokens).
 */
export function isSafePublicToken(value: string | null | undefined): boolean {
  if (!value) return false;
  return PUBLIC_TOKEN_RE.test(value.trim());
}

/**
 * Strips CR, LF, NUL, and other ASCII control characters to prevent
 * SMTP/HTTP header injection (CRLF injection) on single-line fields.
 */
export function sanitizeSingleLine(
  value: string | null | undefined,
  maxLength = 240
): string {
  if (!value) return '';
  return value
    .replace(/[\r\n\0\x01-\x1F\x7F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Removes NUL bytes and dangerous control characters while preserving
 * normal newlines and tabs for multiline text fields (notes, terms, address).
 */
export function stripUnsafeControlChars(
  value: string | null | undefined
): string {
  if (!value) return '';
  return value.replace(/[\0\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/**
 * Extract bare email address from either `email@example.com` or `Name <email@example.com>`.
 */
export function extractEmailAddress(raw: string | null | undefined): string {
  const cleaned = sanitizeSingleLine(raw, 320);
  if (!cleaned) return '';
  const angleMatch = cleaned.match(/<([^<>\s@]+@[^<>\s@]+)>/);
  if (angleMatch?.[1]) {
    return angleMatch[1].trim();
  }
  return cleaned.replace(/["<>]/g, '').trim();
}

/**
 * Verifies that state-changing API requests originate from the same host
 * (CSRF defense-in-depth alongside SameSite session cookies).
 * Allows requests with no Origin/Referer only when Fetch Metadata isn't cross-site.
 */
export function verifySameOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const hostHeader =
    request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!hostHeader) return true;

  const expectedHost = hostHeader.split(',')[0].trim().toLowerCase();

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === expectedHost;
    } catch {
      return false;
    }
  }

  return true;
}

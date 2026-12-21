import { createClient } from '@/prismicio';

/** Used when nothing else is set. */
const FALLBACK = 'https://www.learnguitarcafe.com';

/** "example.com", "https://example.com/" or "https://example.com/path" → "https://example.com" (null if not a web address). */
function normalise(value: unknown): string | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw || raw === 'undefined') return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * The site's public address, without a trailing slash. In order:
 * Prismic Settings → Canonical Url, then NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_DOMAIN or NEXT_PUBLIC_BASE_URL,
 * then https://www.learnguitarcafe.com.
 */
export function siteUrlFrom(canonicalUrl?: unknown): string {
  return (
    normalise(canonicalUrl) ||
    normalise(process.env.NEXT_PUBLIC_SITE_URL) ||
    normalise(process.env.NEXT_PUBLIC_DOMAIN) ||
    normalise(process.env.NEXT_PUBLIC_BASE_URL) ||
    FALLBACK
  );
}

/** Same as siteUrlFrom, reading Canonical Url from the Settings document. */
export async function getSiteUrl(): Promise<string> {
  const settings = await createClient()
    .getSingle('settings')
    .catch(() => null);
  return siteUrlFrom((settings?.data as any)?.canonical_url);
}

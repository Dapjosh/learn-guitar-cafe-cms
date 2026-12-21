import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Called by the Prismic webhook whenever content is published or unpublished.
 *
 * - Expires all cached Prismic data immediately (not "stale-while-revalidate"),
 *   so the very next visitor gets the new content.
 * - Also expires every cached page, including pages pre-built at deploy time.
 *
 * Needs PRISMIC_WEBHOOK_SECRET (same value as the webhook's "Secret" in Prismic), so only Prismic
 * can trigger it. Without it every request is refused: otherwise anyone could keep emptying the cache.
 * Pages still pick up changes within about 30 seconds without the webhook (VERSION_MAX_AGE in prismicio.ts).
 */
export async function POST(request: Request) {
  const expectedSecret = process.env.PRISMIC_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    console.error('[revalidate] PRISMIC_WEBHOOK_SECRET is not set, so the webhook is switched off (see docs/integrations.md)');
    return NextResponse.json({ revalidated: false, message: 'Webhook secret is not set up on the server' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.secret !== 'string' || !timingSafeEqual(digest(body.secret), digest(expectedSecret))) {
    console.warn('[revalidate] Rejected a request with a missing or wrong secret');
    return NextResponse.json({ revalidated: false, message: 'Invalid secret' }, { status: 401 });
  }
  // Prismic's "Trigger it" button on the webhook settings page
  if (body.type === 'test-trigger') return NextResponse.json({ revalidated: false, message: 'Connected' });

  revalidateTag('prismic', { expire: 0 });
  revalidatePath('/', 'layout');

  console.log('[revalidate] Prismic content and all pages revalidated');
  return NextResponse.json({ revalidated: true, now: Date.now() });
}

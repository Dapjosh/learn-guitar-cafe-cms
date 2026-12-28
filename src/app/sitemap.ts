import type { MetadataRoute } from 'next';
import type { PrismicDocument } from '@prismicio/client';

import { createClient, routes } from '@/prismicio';
import { getSiteUrl } from '@/utils/site-url';

/** Types with a page of their own that search engines should see (the video review page is kept out on purpose). */
const LEAVE_OUT = new Set(['review_page', 'review_thanks_page', 'guitar_vision_upload_page', 'settings', 'navigation']);
const PAGE_TYPES = Array.from(new Set(routes.map((r) => r.type).filter((t) => !LEAVE_OUT.has(t))));

const PRIORITY: Record<string, number> = { home: 1, landing_page: 0.9, sales_page: 0.9, courses_page: 0.9, blog: 0.7, blog_post: 0.7, legal: 0.3 };
const FREQUENCY: Record<string, 'daily' | 'weekly' | 'monthly' | 'yearly'> = { home: 'weekly', blog: 'weekly', courses_page: 'weekly', legal: 'yearly' };

/** Every published page, built from the same routes the site uses, so new pages appear automatically. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const client = createClient();
  const [site, ...byType] = await Promise.all([
    getSiteUrl(),
    ...PAGE_TYPES.map((type) => client.getAllByType(type as any).catch(() => [] as PrismicDocument[])),
  ]);

  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];
  for (const doc of (byType as PrismicDocument[][]).flat()) {
    // Pages hidden from search engines in Prismic stay out of the sitemap too
    if (!doc.url || (doc.data as any)?.no_index === true) continue;
    const url = `${site}${doc.url === '/' ? '' : doc.url}`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: doc.last_publication_date,
      changeFrequency: FREQUENCY[doc.type] ?? 'monthly',
      priority: PRIORITY[doc.type] ?? 0.6,
    });
  }
  return entries.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.url.localeCompare(b.url));
}

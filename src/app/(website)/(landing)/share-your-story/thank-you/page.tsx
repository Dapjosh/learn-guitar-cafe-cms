import type { Metadata } from 'next';
import { SliceZone } from '@prismicio/react';

import { createClient } from '@/prismicio';
import { components } from '@/slices';
import ReviewThanks from '@/slices/ReviewThanks';

/**
 * /share-your-story/thank-you: where students land after sending a video review
 * ("Review Thank-You Page" single document in Prismic). Kept out of search engines and AI tools,
 * like the review page itself (noindex meta + X-Robots-Tag header + robots.txt).
 */
const NO_INDEX = 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai';

async function getPage() {
  return createClient()
    .getSingle('review_thanks_page' as any)
    .catch(() => null);
}

export async function generateMetadata(): Promise<Metadata> {
  const d = ((await getPage())?.data ?? {}) as any;
  return {
    title: d.meta_title || d.title || 'Thank you',
    description: d.meta_description || undefined,
    robots: NO_INDEX,
    alternates: { canonical: null },
  };
}

export default async function ReviewThanksPage() {
  const page = await getPage();
  const slices = ((page?.data as any)?.slices ?? []) as any[];
  return (
    <main className="lgc-rt-page">
      {slices.length > 0 ? (
        <SliceZone slices={slices} components={components} />
      ) : (
        // Until the document is published, students still get a thank-you page with the standard wording
        <ReviewThanks slice={{ slice_type: 'review_thanks', variation: 'default', id: 'default-review-thanks', primary: {} }} />
      )}
    </main>
  );
}

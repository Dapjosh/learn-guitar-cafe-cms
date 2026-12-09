import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SliceZone } from '@prismicio/react';

import { createClient } from '@/prismicio';
import { components } from '@/slices';

/**
 * /share-your-story: students send a video review ("Review Page" single document in Prismic).
 * Kept out of search engines and AI tools: noindex meta + X-Robots-Tag header (next.config.js),
 * and AI crawlers are blocked in robots.txt.
 */
const NO_INDEX = 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai';

async function getPage() {
  return createClient()
    .getSingle('review_page' as any)
    .catch(() => null);
}

export async function generateMetadata(): Promise<Metadata> {
  const d = ((await getPage())?.data ?? {}) as any;
  return {
    title: d.meta_title || d.title || 'Share your story',
    description: d.meta_description || undefined,
    robots: NO_INDEX,
    alternates: { canonical: null },
  };
}

export default async function ReviewPage() {
  const page = await getPage();
  if (!page) notFound();
  return (
    <main>
      <SliceZone slices={(page.data as any).slices} components={components} />
    </main>
  );
}

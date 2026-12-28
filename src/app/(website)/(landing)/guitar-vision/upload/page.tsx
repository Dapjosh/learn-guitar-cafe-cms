import type { Metadata } from 'next';
import { SliceZone } from '@prismicio/react';

import { createClient } from '@/prismicio';
import { components } from '@/slices';
import { DEFAULT_SLICES } from './defaults';

/**
 * /guitar-vision/upload: Guitar Vision students send a private 2–3 minute clip for Paul's video
 * reply ("Guitar Vision Upload" single document in Prismic; built-in copy until it's published).
 * Clips go to Bunny's private "Guitar Vision Check-ins" collection and are emailed to Paul, never
 * shown on the site. Kept out of search engines and AI tools: noindex meta + X-Robots-Tag header
 * (next.config.js) and robots.txt.
 */
const NO_INDEX = 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai';

async function getPage() {
  return createClient()
    .getSingle('guitar_vision_upload_page' as any)
    .catch(() => null);
}

export async function generateMetadata(): Promise<Metadata> {
  const d = ((await getPage())?.data ?? {}) as any;
  return {
    title: d.meta_title || d.title || 'Guitar Vision: send your clip',
    description: d.meta_description || undefined,
    robots: NO_INDEX,
    alternates: { canonical: null },
  };
}

export default async function GuitarVisionUploadPage() {
  const page = await getPage();
  const slices = (page?.data as any)?.slices;
  return (
    <main>
      <SliceZone slices={slices?.length ? slices : (DEFAULT_SLICES as any)} components={components} />
    </main>
  );
}

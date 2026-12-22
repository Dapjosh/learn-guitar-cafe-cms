import 'server-only';
import { isFilled, type ImageField } from '@prismicio/client';

import { createClient } from '@/prismicio';
import { autoThumbnail, embedUrl, formatTime, parseTime, parseVideoSource, urlFromField } from '@components/media/media-utils';
import { getBunnyVideoInfo } from '@/utils/bunny';
import type { StoryCard } from './story-types';

/** One published Story document as a card (lean data for the browser). */
async function toCard(doc: any): Promise<StoryCard> {
  const d = doc.data || {};
  const source = parseVideoSource(urlFromField(d.video));
  const bunny = source?.provider === 'bunny' ? await getBunnyVideoInfo(source.libraryId, source.id) : null;
  const typed = parseTime(d.duration);
  const seconds = typed ?? bunny?.length ?? null;
  const poster: ImageField | string | null = isFilled.image(d.poster) ? d.poster : bunny?.thumbnail || autoThumbnail(source) || null;
  return {
    id: doc.id,
    kind: source ? 'video' : 'written',
    name: d.name || 'A student',
    place: d.place || '',
    course: d.course || '',
    quote: d.quote || '',
    avatar: isFilled.image(d.avatar) ? d.avatar : null,
    rating: d.rating === 'None' ? 0 : Number(d.rating) || 5,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    video: source
      ? source.provider === 'file'
        ? { type: 'file', src: source.url }
        : { type: 'embed', src: embedUrl(source, { autoplay: true }) || '' }
      : null,
    poster,
    duration: seconds ? formatTime(seconds) : '',
  };
}

const ORDER = [
  { field: 'my.story.display_order', direction: 'asc' as const },
  { field: 'document.first_publication_date', direction: 'desc' as const },
];

/** Every published story, in display order (then newest first). */
export async function getStories(): Promise<StoryCard[]> {
  const docs = await createClient()
    .getAllByType('story' as any, { orderings: ORDER })
    .catch((error) => {
      console.error('[stories] Could not load stories:', error instanceof Error ? error.message : error);
      return [];
    });
  return Promise.all(docs.map(toCard));
}

/** Stories picked in a slice (in the editor's order); missing or unpublished ones are skipped. */
export async function getStoriesByIds(ids: string[]): Promise<StoryCard[]> {
  if (!ids.length) return [];
  const docs = await createClient()
    .getAllByIDs(ids)
    .catch(() => []);
  const byId = new Map(docs.filter((d: any) => d.type === 'story').map((d: any) => [d.id, d]));
  return Promise.all(ids.map((id) => byId.get(id)).filter(Boolean).map(toCard));
}

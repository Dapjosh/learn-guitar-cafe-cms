import type { Chapter } from '@/components/media/media-utils';

/**
 * Reads a video's chapters from Bunny Stream (the chapters set in the Bunny dashboard).
 * Server-only: needs the BUNNY_STREAM_API_KEY environment variable (Stream library API key).
 * Results are cached for an hour. Returns [] when unavailable.
 */
export async function getBunnyChapters(libraryId?: string, videoId?: string): Promise<Chapter[]> {
  const apiKey = process.env.BUNNY_STREAM_API_KEY;
  if (!apiKey || !libraryId || !videoId) return [];

  try {
    const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, {
      headers: { AccessKey: apiKey, Accept: 'application/json' },
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      console.error('[bunny] Could not load video details', res.status);
      return [];
    }
    const data = await res.json();
    return (Array.isArray(data?.chapters) ? data.chapters : [])
      .map((c: any) => ({ title: String(c?.title || '').trim(), start: Number(c?.start) }))
      .filter((c: Chapter) => c.title && Number.isFinite(c.start) && c.start >= 0)
      .sort((a: Chapter, b: Chapter) => a.start - b.start);
  } catch (error) {
    console.error('[bunny] Chapters request failed', error);
    return [];
  }
}

/**
 * A Bunny Stream video's length (seconds) and cover image. The cover needs BUNNY_STREAM_CDN_HOST,
 * the library's CDN hostname (Bunny → Stream → your library → API → "CDN Hostname", e.g. vz-1a2b3c.b-cdn.net).
 * Server-only, cached for an hour; nulls when Bunny isn't connected or the video is in another library.
 */
export async function getBunnyVideoInfo(libraryId?: string, videoId?: string): Promise<{ length: number | null; thumbnail: string | null }> {
  const none = { length: null, thumbnail: null };
  const apiKey = process.env.BUNNY_STREAM_API_KEY;
  const ownLibrary = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  if (!apiKey || !libraryId || !videoId || (ownLibrary && ownLibrary !== libraryId)) return none;
  try {
    const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, {
      headers: { AccessKey: apiKey, Accept: 'application/json' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return none;
    const data = await res.json();
    const host = process.env.BUNNY_STREAM_CDN_HOST?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const file = typeof data?.thumbnailFileName === 'string' && /^[\w.-]+$/.test(data.thumbnailFileName) ? data.thumbnailFileName : 'thumbnail.jpg';
    return {
      length: Number(data?.length) > 0 ? Number(data.length) : null,
      thumbnail: host ? `https://${host}/${videoId}/${file}` : null,
    };
  } catch {
    return none;
  }
}

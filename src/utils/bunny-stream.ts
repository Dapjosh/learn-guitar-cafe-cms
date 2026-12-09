import { createHash } from 'node:crypto';
import { repositoryName } from '@/prismicio';

/**
 * Copies videos uploaded to Prismic (Media Study Card "Video" field) into a Bunny Stream library,
 * which converts them for smooth playback and chapters. Bunny downloads the file from Prismic itself.
 * Server-only. Needs BUNNY_STREAM_API_KEY and BUNNY_STREAM_LIBRARY_ID.
 */
const API = 'https://video.bunnycdn.com/library';
const VIDEO = /\.(mp4|m4v|mov|webm|mkv|avi)$/i;
// Bunny video statuses: 4 Finished; 7 and 8 are "just in time" encoding, also playable
const PLAYABLE = new Set([4, 7, 8]);
const FAILED = new Set([5, 6]);

const config = () => {
  const key = process.env.BUNNY_STREAM_API_KEY;
  const library = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  return key && library && /^\d+$/.test(library) ? { key, library } : null;
};
export const isBunnyStreamConfigured = () => config() !== null;

/** A Prismic video upload, and the unique title it gets in Bunny (so it can be found again). */
export function streamTarget(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const fromThisRepo =
    url.hostname === `${repositoryName}.cdn.prismic.io` ||
    (url.hostname === 'prismic-io.s3.amazonaws.com' && url.pathname.startsWith(`/${repositoryName}/`));
  if (url.protocol !== 'https:' || !fromThisRepo || !VIDEO.test(url.pathname)) return null;
  const id = createHash('sha256').update(`${url.hostname}${url.pathname}`).digest('hex').slice(0, 16);
  const name = decodeURIComponent(url.pathname.split('/').pop() || 'video').slice(0, 120);
  return { source: `${url.origin}${url.pathname}`, title: `lgc-${id} ${name}` };
}

type StreamVideo = { guid: string; status: number; title: string };

async function find(title: string, init: RequestInit & { next?: any }): Promise<StreamVideo | null> {
  const c = config();
  if (!c) return null;
  const tag = title.split(' ')[0]; // the unique part
  const res = await fetch(`${API}/${c.library}/videos?search=${encodeURIComponent(tag)}&itemsPerPage=20`, {
    ...init,
    headers: { AccessKey: c.key, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Bunny Stream answered ${res.status}`);
  const items: StreamVideo[] = (await res.json())?.items || [];
  return items.find((v) => v.title === title) || items.find((v) => v.title?.startsWith(`${tag} `)) || null;
}

/** The Bunny Stream player address for an uploaded video, once Bunny has finished converting it. */
export async function streamEmbedUrl(raw: string): Promise<string | null> {
  const c = config();
  const target = c && streamTarget(raw);
  if (!c || !target) return null;
  try {
    // Checked every minute, so the page switches to Bunny by itself when converting finishes
    const video = await find(target.title, { next: { revalidate: 60, tags: ['prismic'] }, signal: AbortSignal.timeout(4000) });
    return video && PLAYABLE.has(video.status) ? `https://iframe.mediadelivery.net/embed/${c.library}/${video.guid}` : null;
  } catch (error) {
    console.error('[bunny-stream] Lookup failed:', error instanceof Error ? error.message : error);
    return null;
  }
}

export type StreamResult = { file: string; status: 'sent to Bunny' | 'already there' | 'converting' | 'failed'; message?: string };

/** Asks Bunny Stream to fetch a Prismic video, unless it already has it. */
export async function copyVideoToBunny(raw: string): Promise<StreamResult> {
  const c = config();
  const target = streamTarget(raw);
  if (!c || !target) return { file: raw, status: 'failed', message: 'Not an uploaded video, or Bunny Stream is not set up' };
  const file = target.title.slice(target.title.indexOf(' ') + 1);
  try {
    const existing = await find(target.title, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (existing && !FAILED.has(existing.status)) return { file, status: PLAYABLE.has(existing.status) ? 'already there' : 'converting' };

    const res = await fetch(`${API}/${c.library}/videos/fetch`, {
      method: 'POST',
      cache: 'no-store',
      headers: { AccessKey: c.key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ url: target.source, title: target.title }),
      signal: AbortSignal.timeout(20000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body?.success === false) throw new Error(`Bunny Stream answered ${res.status}${body?.message ? `: ${String(body.message).slice(0, 120)}` : ''}`);
    return { file, status: 'sent to Bunny' };
  } catch (error) {
    return { file, status: 'failed', message: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/** Library check for the editor status page. */
export async function checkBunnyStream(): Promise<number> {
  const c = config();
  if (!c) throw new Error('not set up');
  const res = await fetch(`${API}/${c.library}/videos?itemsPerPage=1`, {
    headers: { AccessKey: c.key, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'the API key was refused' : res.status === 404 ? 'library not found' : `Bunny answered ${res.status}`);
  return Number((await res.json())?.totalItems) || 0;
}

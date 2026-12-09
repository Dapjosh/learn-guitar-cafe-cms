import { createHash } from 'node:crypto';
import { repositoryName } from '@/prismicio';
import { urlFromField } from '@components/media/media-utils';

/**
 * Copies Media Study Card files (Guitar Pro, MP3, backing track, PDF) from Prismic to Bunny Storage.
 * Server-only. Needs BUNNY_STORAGE_ZONE, BUNNY_STORAGE_PASSWORD and BUNNY_CDN_URL;
 * BUNNY_STORAGE_HOST is only needed when the storage zone's main region isn't Frankfurt.
 */
const FOLDER = 'media-study-cards';
const MAX_BYTES = 100 * 1024 * 1024;
const FIELDS = ['gp_file', 'audio_file', 'backing_track', 'pdf_file'] as const;
// A .gp file is itself a zip, so .zip is accepted in case Prismic refuses the .gp extension
const EXTENSIONS: Record<string, string> = {
  gp: 'application/octet-stream',
  gp3: 'application/octet-stream',
  gp4: 'application/octet-stream',
  gp5: 'application/octet-stream',
  gpx: 'application/octet-stream',
  zip: 'application/octet-stream',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  pdf: 'application/pdf',
};

const storageConfig = () => {
  const zone = process.env.BUNNY_STORAGE_ZONE;
  const password = process.env.BUNNY_STORAGE_PASSWORD;
  const cdn = process.env.BUNNY_CDN_URL?.replace(/\/+$/, '');
  if (!zone || !password || !cdn) return null;
  const host = (process.env.BUNNY_STORAGE_HOST || 'storage.bunnycdn.com').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return { password, cdn, base: `https://${host}/${zone}` };
};

export const isBunnyStorageConfigured = () => storageConfig() !== null;

/** Where a Prismic file is kept on Bunny, or null when it isn't an uploaded study card file. */
function target(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const fromThisRepo =
    url.hostname === `${repositoryName}.cdn.prismic.io` ||
    (url.hostname === 'prismic-io.s3.amazonaws.com' && url.pathname.startsWith(`/${repositoryName}/`));
  if (url.protocol !== 'https:' || !fromThisRepo) return null;

  const last = decodeURIComponent(url.pathname.split('/').pop() || '');
  const ext = last.split('.').pop()?.toLowerCase() || '';
  const contentType = EXTENSIONS[ext];
  if (!contentType || !last.includes('.')) return null;

  // The address identifies the upload, so a replaced file gets its own folder and is never mixed up with the old one
  const id = createHash('sha256').update(`${url.hostname}${url.pathname}`).digest('hex').slice(0, 20);
  const name = last.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[.-]+/, '').slice(-100);
  return { source: `${url.origin}${url.pathname}${url.search}`, dir: `${FOLDER}/${id}`, name, contentType };
}

/** Size of the stored copy, or null when there isn't one. */
async function storedSize(dir: string, name: string, init: RequestInit & { next?: any }): Promise<number | null> {
  const config = storageConfig();
  if (!config) return null;
  const res = await fetch(`${config.base}/${dir}/`, { ...init, headers: { AccessKey: config.password, Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Bunny Storage answered ${res.status}`);
  const files = await res.json();
  const match = Array.isArray(files) ? files.find((f: any) => f?.ObjectName === name && !f?.IsDirectory) : null;
  return match && match.Length > 0 ? Number(match.Length) : null;
}

/** Addresses to load a study card file from: the Bunny copy first when it exists, then the original. */
export async function studyCardFileUrls(field: unknown): Promise<string[]> {
  const url = urlFromField(field);
  if (!url) return [];
  const config = storageConfig();
  const file = config && target(url);
  if (!config || !file) return [url];
  try {
    const size = await storedSize(file.dir, file.name, { next: { revalidate: 30, tags: ['prismic'] }, signal: AbortSignal.timeout(4000) });
    return size ? [`${config.cdn}/${file.dir}/${encodeURIComponent(file.name)}`, url] : [url];
  } catch (error) {
    console.error('[bunny-storage] Lookup failed:', error instanceof Error ? error.message : error);
    return [url];
  }
}

/** Every Media Study Card file in a Prismic document (in any of its slice zones). */
export function studyCardFiles(doc: any): string[] {
  const urls = Object.values(doc?.data || {})
    .flatMap((zone) => (Array.isArray(zone) ? zone : []))
    .filter((slice: any) => slice?.slice_type === 'media_study_card')
    .flatMap((slice: any) => FIELDS.map((f) => urlFromField(slice.primary?.[f])));
  return Array.from(new Set(urls.filter((u) => u && target(u))));
}

/** Videos uploaded to Prismic in Media Study Cards (copied to Bunny Stream, see bunny-stream.ts). */
export function studyCardVideos(doc: any): string[] {
  const urls = Object.values(doc?.data || {})
    .flatMap((zone) => (Array.isArray(zone) ? zone : []))
    .filter((slice: any) => slice?.slice_type === 'media_study_card')
    .map((slice: any) => urlFromField(slice.primary?.video));
  return Array.from(new Set(urls.filter(Boolean)));
}

export type CopyResult = { file: string; status: 'copied' | 'already there' | 'failed'; message?: string };

/** Copies one Prismic file to Bunny Storage unless it's already there. */
export async function copyToBunny(url: string): Promise<CopyResult> {
  const config = storageConfig();
  const file = target(url);
  if (!config || !file) return { file: url, status: 'failed', message: 'Not a study card file' };
  try {
    if (await storedSize(file.dir, file.name, { cache: 'no-store' })) return { file: file.name, status: 'already there' };

    const source = await fetch(file.source, { cache: 'no-store', redirect: 'error' });
    if (!source.ok) throw new Error(`Prismic answered ${source.status}`);
    if (Number(source.headers.get('content-length')) > MAX_BYTES) throw new Error('File is over 100 MB');
    const body = Buffer.from(await source.arrayBuffer());
    if (body.length === 0 || body.length > MAX_BYTES) throw new Error('File is empty or over 100 MB');

    const res = await fetch(`${config.base}/${file.dir}/${encodeURIComponent(file.name)}`, {
      method: 'PUT',
      cache: 'no-store',
      headers: {
        AccessKey: config.password,
        'Content-Type': file.contentType,
        // Bunny rejects the upload if it doesn't arrive intact
        Checksum: createHash('sha256').update(body).digest('hex').toUpperCase(),
      },
      body: new Uint8Array(body),
    });
    if (!res.ok) throw new Error(`Bunny Storage answered ${res.status}`);
    return { file: file.name, status: 'copied' };
  } catch (error) {
    return { file: file.name, status: 'failed', message: error instanceof Error ? error.message : 'Unknown error' };
  }
}

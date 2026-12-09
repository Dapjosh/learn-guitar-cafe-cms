import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

import { createClient } from '@/prismicio';
import { copyToBunny, isBunnyStorageConfigured, studyCardFiles, studyCardVideos, type CopyResult } from '@/utils/bunny-storage';
import { copyVideoToBunny, isBunnyStreamConfigured, streamTarget, type StreamResult } from '@/utils/bunny-stream';

export const maxDuration = 60;

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Called by a Prismic webhook when content is published: copies the files in the published
 * documents' Media Study Cards to Bunny Storage, then refreshes the pages so they use the copies.
 * Files already copied are skipped, so it's safe to call again.
 *
 * Send {"secret": "...", "all": true} to copy the files of everything already published.
 */
export async function POST(request: Request) {
  const expected = process.env.BUNNY_SYNC_SECRET;
  const storage = isBunnyStorageConfigured();
  const stream = isBunnyStreamConfigured();
  if (!expected || (!storage && !stream)) {
    return NextResponse.json({ message: 'Bunny copying is not set up (see docs/media-study-card-guide.md)' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.secret !== 'string' || !timingSafeEqual(digest(body.secret), digest(expected))) {
    console.warn('[bunny-sync] Rejected a request with a missing or wrong secret');
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }
  if (body.type === 'test-trigger') return NextResponse.json({ message: 'Connected' });

  const ids: string[] = (Array.isArray(body.documents) ? body.documents : []).filter((id: unknown) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id));
  if (!body.all && ids.length === 0) return NextResponse.json({ message: 'No documents to check', results: [] });

  const client = createClient({ fetchOptions: { cache: 'no-store' } } as any);
  let docs: any[];
  try {
    // The version this webhook is about, so the newest content is read even if it's only just been published
    const ref = typeof body.masterRef === 'string' && /^[\w-]{1,64}$/.test(body.masterRef) ? body.masterRef : undefined;
    docs = body.all ? await client.dangerouslyGetAll({ lang: '*' }) : await client.getAllByIDs(ids, { lang: '*', ref });
  } catch (error) {
    console.error('[bunny-sync] Could not read Prismic:', error instanceof Error ? error.message : error);
    return NextResponse.json({ message: 'Could not read Prismic' }, { status: 502 });
  }

  // One at a time, so a few large files don't use up the server's memory
  const results: (CopyResult | StreamResult)[] = [];
  // Files (Guitar Pro, audio, PDF) to Bunny Storage
  if (storage) for (const url of Array.from(new Set(docs.flatMap(studyCardFiles)))) results.push(await copyToBunny(url));
  // Uploaded videos to Bunny Stream: Bunny downloads them itself, so size doesn't matter here
  if (stream) for (const url of Array.from(new Set(docs.flatMap(studyCardVideos))).filter((u) => streamTarget(u))) results.push(await copyVideoToBunny(url));

  if (results.some((r) => r.status === 'copied')) {
    revalidateTag('prismic', { expire: 0 });
    revalidatePath('/', 'layout');
  }
  const failed = results.filter((r) => r.status === 'failed');
  if (failed.length > 0) console.error('[bunny-sync] Failed:', JSON.stringify(failed));
  return NextResponse.json({ results }, { status: failed.length > 0 ? 502 : 200 });
}

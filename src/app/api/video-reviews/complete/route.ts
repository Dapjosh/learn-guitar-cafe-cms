import { NextResponse } from 'next/server';
import { checkReviewToken, finishReviewUpload, isVideoReviewsConfigured } from '@/utils/video-reviews';

export const dynamic = 'force-dynamic';

/** Step 2: the browser's upload to Bunny finished. Checks it, then emails the admin. */
export async function POST(request: Request) {
  if (!isVideoReviewsConfigured()) return NextResponse.json({ message: 'Video reviews are not switched on yet.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  const videoId = String(body?.videoId || '');
  if (!/^[0-9a-f-]{36}$/i.test(videoId) || !checkReviewToken(videoId, String(body?.token || ''))) {
    return NextResponse.json({ message: 'This upload can’t be confirmed.' }, { status: 403 });
  }
  try {
    const result = await finishReviewUpload(videoId);
    return result.ok
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ message: result.reason === 'too large' ? 'This video is too large.' : 'The video didn’t arrive. Please try again.' }, { status: 409 });
  } catch (error) {
    console.error('[video-reviews] Could not confirm an upload:', error instanceof Error ? error.message : error);
    return NextResponse.json({ message: 'Your video was uploaded, but we couldn’t confirm it. Please let us know.' }, { status: 502 });
  }
}

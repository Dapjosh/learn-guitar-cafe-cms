import { NextResponse } from 'next/server';
import { isVideoReviewsConfigured, MAX_REVIEW_MB, startReviewUpload } from '@/utils/video-reviews';

export const dynamic = 'force-dynamic';

const clean = (value: unknown, max: number) =>
  String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .trim()
    .slice(0, max);
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-m4v|3gpp)$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best effort: a few uploads per visitor per hour (per server instance)
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  times.push(now);
  recent.set(ip, times);
  if (recent.size > 5000) recent.clear();
  return times.length > 6;
}

/** Step 1 of sending a review: checks the details and returns a signed, short-lived upload permission. */
export async function POST(request: Request) {
  if (!isVideoReviewsConfigured()) return NextResponse.json({ message: 'Video reviews are not switched on yet.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ message: 'Please try again.' }, { status: 400 });

  // Honeypot: real visitors never fill this field
  if (clean(body.company_website, 200)) return NextResponse.json({ message: 'Thanks!' }, { status: 400 });

  const ip = request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (tooMany(ip)) return NextResponse.json({ message: 'Too many uploads from here. Please try again in an hour.' }, { status: 429 });

  // "checkin": a private Guitar Vision check-in (name, email, note); otherwise a public video review
  const kind = body.kind === 'checkin' ? 'checkin' : 'review';
  const size = Number(body.size);
  const type = clean(body.type, 40).toLowerCase();
  const errors: Record<string, string> = {};
  let details;
  if (kind === 'checkin') {
    details = { name: clean(body.name, 80), email: clean(body.email, 160).toLowerCase(), note: clean(body.note, 1500) };
    if (!details.name) errors.name = 'Please add your name.';
    if (!EMAIL.test(details.email)) errors.email = 'Please add your email address, so Paul can send your reply.';
  } else {
    details = { name: clean(body.name, 80), course: clean(body.course, 120), quote: clean(body.quote, 600), consent: body.consent === true };
    if (!details.name) errors.name = 'Please add your first name and city.';
    if (!details.consent) errors.consent = 'Please tick the permission box.';
  }
  if (!VIDEO_TYPES.test(type)) errors.video = 'Please use an MP4 or MOV video.';
  if (!(size > 0) || size > MAX_REVIEW_MB * 1024 * 1024) errors.video = 'This video is too large.';
  if (Object.keys(errors).length) return NextResponse.json({ message: 'Please check the form.', errors }, { status: 400 });

  try {
    return NextResponse.json(await startReviewUpload(details, type, kind));
  } catch (error) {
    console.error('[video-reviews] Could not start an upload:', error instanceof Error ? error.message : error);
    return NextResponse.json({ message: 'Sorry, uploads aren’t working right now. Please try again later.' }, { status: 502 });
  }
}

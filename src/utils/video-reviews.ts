import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@/prismicio';

/**
 * Student video reviews, uploaded from the browser straight to Bunny Stream (resumable TUS upload),
 * into a "Student Reviews" collection. The server only creates the empty video and signs a
 * short-lived upload permission, so large phone videos never pass through (or time out) our server,
 * and the Bunny API key never reaches the browser.
 * Server-only. Needs BUNNY_STREAM_API_KEY and BUNNY_STREAM_LIBRARY_ID;
 * BUNNY_REVIEWS_COLLECTION_ID is optional (otherwise a "Student Reviews" collection is found or created).
 */
const API = 'https://video.bunnycdn.com/library';
const COLLECTION_NAME = 'Student Reviews';
const UPLOAD_WINDOW = 2 * 60 * 60; // seconds a signed upload stays valid
export const MAX_REVIEW_MB = 1024; // hard limit, whatever the page says

const config = () => {
  const key = process.env.BUNNY_STREAM_API_KEY;
  const library = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  return key && library && /^\d+$/.test(library) ? { key, library } : null;
};
export const isVideoReviewsConfigured = () => config() !== null;

async function bunny(path: string, init: RequestInit = {}) {
  const c = config()!;
  const res = await fetch(`${API}/${c.library}${path}`, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: { AccessKey: c.key, Accept: 'application/json', 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!res.ok) throw new Error(`Bunny Stream answered ${res.status} for ${init.method || 'GET'} ${path.split('?')[0]}`);
  return res.status === 204 ? null : res.json();
}

let collectionId: string | null = null;
/** The "Student Reviews" collection: from BUNNY_REVIEWS_COLLECTION_ID, or found/created by name. */
async function reviewsCollection(): Promise<string> {
  const fromEnv = process.env.BUNNY_REVIEWS_COLLECTION_ID?.trim();
  if (fromEnv) return fromEnv;
  if (collectionId) return collectionId;
  const list = await bunny(`/collections?search=${encodeURIComponent(COLLECTION_NAME)}&itemsPerPage=100`);
  const found = (list?.items || []).find((c: any) => c?.name === COLLECTION_NAME);
  collectionId = found?.guid || (await bunny('/collections', { method: 'POST', body: JSON.stringify({ name: COLLECTION_NAME }) })).guid;
  return collectionId!;
}

// --- Signed tokens: tie the "finished" call to a video this server created ---
const tokenKey = () => createHash('sha256').update(`video-reviews:${config()!.key}`).digest();
const sign = (text: string) => createHmac('sha256', tokenKey()).update(text).digest('base64url');
export const reviewToken = (videoId: string, expires: number) => `${expires}.${sign(`${videoId}.${expires}`)}`;
export function checkReviewToken(videoId: string, token: string) {
  const [expires, mac] = String(token).split('.');
  if (!/^\d+$/.test(expires) || !mac || Number(expires) < Date.now() / 1000) return false;
  const want = Buffer.from(sign(`${videoId}.${expires}`));
  const got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got);
}

export type ReviewDetails = { name: string; course: string; quote: string; consent: boolean };

/** Creates the empty video in the collection and signs the browser's upload (Bunny's TUS signature). */
export async function startReviewUpload(details: ReviewDetails, fileType: string) {
  const c = config();
  if (!c) throw new Error('not configured');
  const collection = await reviewsCollection();
  const date = new Date().toISOString().slice(0, 10);
  const video = await bunny('/videos', { method: 'POST', body: JSON.stringify({ title: `Review: ${details.name} (${date})`, collectionId: collection }) });
  const videoId: string = video.guid;
  // The student's answers travel with the video, so they're in Bunny too
  await bunny(`/videos/${videoId}`, {
    method: 'POST',
    body: JSON.stringify({
      metaTags: [
        { property: 'name', value: details.name },
        { property: 'course', value: details.course || '-' },
        { property: 'quote', value: details.quote || '-' },
        { property: 'consent', value: details.consent ? 'yes: may be shown on learnguitarcafe.com' : 'no' },
        { property: 'submitted', value: new Date().toISOString() },
      ],
    }),
  }).catch((error) => console.error('[video-reviews] Could not save the details on the video:', error.message));

  const expires = Math.floor(Date.now() / 1000) + UPLOAD_WINDOW;
  return {
    videoId,
    libraryId: c.library,
    expires,
    // SHA256(library_id + api_key + expiration_time + video_id), as Bunny's TUS upload expects
    signature: createHash('sha256').update(`${c.library}${c.key}${expires}${videoId}`).digest('hex'),
    collectionId: collection,
    token: reviewToken(videoId, expires),
    fileType,
  };
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function recipient() {
  const client = createClient({ fetchOptions: { cache: 'no-store' } } as any);
  const page = await client.getSingle('review_page' as any).catch(() => null);
  const contact = await client.getSingle('contact').catch(() => null);
  const options = [(page?.data as any)?.notify_email, (contact?.data as any)?.email_address, process.env.CONTACT_TO_EMAIL];
  return options.map((v) => String(v || '').trim()).find((v) => EMAIL.test(v)) || null;
}

/** After the browser's upload: checks the video arrived, then emails the admin (once per video). */
export async function finishReviewUpload(videoId: string): Promise<{ ok: boolean; reason?: string }> {
  const c = config();
  if (!c) return { ok: false, reason: 'not configured' };
  const video = await bunny(`/videos/${videoId}`);
  const tags: { property: string; value: string }[] = video?.metaTags || [];
  const tag = (name: string) => tags.find((t) => t.property === name)?.value || '';
  if (!video || video.status === 0) return { ok: false, reason: 'the video has not arrived' };
  if (Number(video.storageSize) > MAX_REVIEW_MB * 1024 * 1024) {
    await bunny(`/videos/${videoId}`, { method: 'DELETE' }).catch(() => {});
    return { ok: false, reason: 'too large' };
  }
  if (tag('notified') === 'yes') return { ok: true }; // already emailed

  const playUrl = `https://iframe.mediadelivery.net/play/${c.library}/${videoId}`;
  const to = await recipient();
  const apiKey = process.env.RESEND_API_KEY;
  if (!to || !apiKey) {
    console.error('[video-reviews] Review uploaded, but no email sent: needs RESEND_API_KEY and a notification address.');
    return { ok: true };
  }
  const rows: [string, string][] = [
    ['Name and city', tag('name')],
    ['Course or lesson', tag('course')],
    ['Quote', tag('quote')],
    ['Permission', tag('consent')],
    ['Submitted', tag('submitted')],
  ];
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Learn Guitar Cafe <onboarding@resend.dev>',
      to: [to],
      subject: `New video review from ${tag('name').replace(/[\r\n]+/g, ' ').slice(0, 80)}`,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nWatch: ${playUrl}\nIn Bunny: Stream → library ${c.library} → collection "${COLLECTION_NAME}" → video ${videoId}`,
      html: `<p>A student sent a video review.</p><table cellpadding="6" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#78716c">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
        .join('')}</table><p><a href="${playUrl}">Watch the video</a></p><p style="color:#78716c;font-size:12px">In Bunny: Stream → library ${escapeHtml(c.library)} → collection “${COLLECTION_NAME}” → video ${escapeHtml(videoId)}. New videos can take a few minutes to finish processing.</p>`,
    }),
  }).catch((error) => {
    console.error('[video-reviews] Email failed:', error.message);
    return null;
  });
  if (!res?.ok) {
    console.error('[video-reviews] Email not sent:', res?.status);
    return { ok: true };
  }
  await bunny(`/videos/${videoId}`, { method: 'POST', body: JSON.stringify({ metaTags: [...tags.filter((t) => t.property !== 'notified'), { property: 'notified', value: 'yes' }] }) }).catch(() => {});
  return { ok: true };
}

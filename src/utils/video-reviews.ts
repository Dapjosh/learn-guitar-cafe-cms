import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@/prismicio';

/**
 * Student video reviews, uploaded from the browser straight to Bunny Stream (resumable TUS upload),
 * into a "Student Reviews" collection. The server only creates the empty video and signs a
 * short-lived upload permission, so large phone videos never pass through (or time out) our server,
 * and the Bunny API key never reaches the browser.
 * Server-only. Needs BUNNY_STREAM_API_KEY and BUNNY_STREAM_LIBRARY_ID;
 * BUNNY_REVIEWS_COLLECTION_ID is optional (otherwise a "Student Reviews" collection is found or created).
 *
 * Guitar Vision private check-ins (/guitar-vision/upload) use the same upload, but go into their own
 * "Guitar Vision Check-ins" collection (or BUNNY_CHECKINS_COLLECTION_ID), are never shown anywhere
 * on the site, and email Paul the student's name, email, note and a watch link. With
 * BUNNY_STREAM_TOKEN_KEY (the library's token authentication key) that link is signed and expires.
 */
const API = 'https://video.bunnycdn.com/library';
const COLLECTION_NAME = 'Student Reviews';
export type UploadKind = 'review' | 'checkin';
const COLLECTIONS: Record<UploadKind, { name: string; env: string }> = {
  review: { name: COLLECTION_NAME, env: 'BUNNY_REVIEWS_COLLECTION_ID' },
  checkin: { name: 'Guitar Vision Check-ins', env: 'BUNNY_CHECKINS_COLLECTION_ID' },
};
/** How long a signed watch link in Paul's email works (when BUNNY_STREAM_TOKEN_KEY is set). */
const WATCH_LINK_DAYS = 60;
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

const collectionIds: Partial<Record<UploadKind, string>> = {};
/** The kind's collection ("Student Reviews" or "Guitar Vision Check-ins"): from its env variable, or found/created by name. */
async function uploadCollection(kind: UploadKind): Promise<string> {
  const { name, env } = COLLECTIONS[kind];
  const fromEnv = process.env[env]?.trim();
  if (fromEnv) return fromEnv;
  if (collectionIds[kind]) return collectionIds[kind]!;
  const list = await bunny(`/collections?search=${encodeURIComponent(name)}&itemsPerPage=100`);
  const found = (list?.items || []).find((c: any) => c?.name === name);
  collectionIds[kind] = found?.guid || (await bunny('/collections', { method: 'POST', body: JSON.stringify({ name }) })).guid;
  return collectionIds[kind]!;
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
export type CheckinDetails = { name: string; email: string; note: string };

/** Creates the empty video in the kind's collection and signs the browser's upload (Bunny's TUS signature). */
export async function startReviewUpload(
  details: ReviewDetails | CheckinDetails,
  fileType: string,
  kind: UploadKind = 'review',
) {
  const c = config();
  if (!c) throw new Error('not configured');
  const collection = await uploadCollection(kind);
  const date = new Date().toISOString().slice(0, 10);
  const title = `${kind === 'checkin' ? 'Check-in' : 'Review'}: ${details.name} (${date})`;
  const video = await bunny('/videos', { method: 'POST', body: JSON.stringify({ title, collectionId: collection }) });
  const videoId: string = video.guid;
  // The student's answers travel with the video, so they're in Bunny too
  const submitted = { property: 'submitted', value: new Date().toISOString() };
  const metaTags =
    kind === 'checkin'
      ? [
          { property: 'kind', value: 'checkin' },
          { property: 'name', value: details.name },
          { property: 'email', value: (details as CheckinDetails).email },
          { property: 'note', value: (details as CheckinDetails).note || '-' },
          { property: 'private', value: 'yes: Guitar Vision check-in, never shown on the site' },
          submitted,
        ]
      : [
          { property: 'name', value: details.name },
          { property: 'course', value: (details as ReviewDetails).course || '-' },
          { property: 'quote', value: (details as ReviewDetails).quote || '-' },
          { property: 'consent', value: (details as ReviewDetails).consent ? 'yes: may be shown on learnguitarcafe.com' : 'no' },
          submitted,
        ];
  await bunny(`/videos/${videoId}`, { method: 'POST', body: JSON.stringify({ metaTags }) }).catch((error) =>
    console.error('[video-reviews] Could not save the details on the video:', error.message),
  );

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

/**
 * Watch link for the email. With BUNNY_STREAM_TOKEN_KEY (Bunny → Stream → library → Security →
 * token authentication key) the link is signed and stops working after WATCH_LINK_DAYS, so only
 * someone holding the email can watch it.
 */
function watchUrl(library: string, videoId: string) {
  const base = `https://iframe.mediadelivery.net/play/${library}/${videoId}`;
  const key = process.env.BUNNY_STREAM_TOKEN_KEY?.trim();
  if (!key) return base;
  const expires = Math.floor(Date.now() / 1000) + WATCH_LINK_DAYS * 24 * 60 * 60;
  const token = createHash('sha256').update(`${key}${videoId}${expires}`).digest('hex');
  return `${base}?token=${token}&expires=${expires}`;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function recipient(kind: UploadKind) {
  const client = createClient({ fetchOptions: { cache: 'no-store' } } as any);
  const page = await client.getSingle((kind === 'checkin' ? 'guitar_vision_upload_page' : 'review_page') as any).catch(() => null);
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
  const kind: UploadKind = tag('kind') === 'checkin' ? 'checkin' : 'review';

  const playUrl = watchUrl(c.library, videoId);
  const to = await recipient(kind);
  const apiKey = process.env.RESEND_API_KEY;
  if (!to || !apiKey) {
    console.error('[video-reviews] Review uploaded, but no email sent: needs RESEND_API_KEY and a notification address.');
    return { ok: true };
  }
  const checkin = kind === 'checkin';
  const rows: [string, string][] = checkin
    ? [
        ['Name', tag('name')],
        ['Email', tag('email')],
        ['What they’re working on', tag('note')],
        ['Submitted', tag('submitted')],
      ]
    : [
        ['Name and city', tag('name')],
        ['Course or lesson', tag('course')],
        ['Quote', tag('quote')],
        ['Permission', tag('consent')],
        ['Submitted', tag('submitted')],
      ];
  const who = tag('name').replace(/[\r\n]+/g, ' ').slice(0, 80);
  const collectionName = COLLECTIONS[kind].name;
  const replyTo = checkin && EMAIL.test(tag('email')) ? tag('email') : null;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Learn Guitar Cafe <onboarding@resend.dev>',
      to: [to],
      // Check-ins: "Reply" in Paul's mail app answers the student
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject: checkin ? `New Guitar Vision check-in from ${who}` : `New video review from ${who}`,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nWatch${checkin ? ' (private link, don’t share)' : ''}: ${playUrl}\nIn Bunny: Stream → library ${c.library} → collection "${collectionName}" → video ${videoId}`,
      html: `<p>${checkin ? 'A student sent a private Guitar Vision check-in. Reply to this email to answer them.' : 'A student sent a video review.'}</p><table cellpadding="6" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#78716c;vertical-align:top">${escapeHtml(k)}</td><td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`)
        .join('')}</table><p><a href="${playUrl}">Watch the video${checkin ? ' (private link, please don’t share)' : ''}</a></p><p style="color:#78716c;font-size:12px">In Bunny: Stream → library ${escapeHtml(c.library)} → collection “${escapeHtml(collectionName)}” → video ${escapeHtml(videoId)}. New videos can take a few minutes to finish processing.</p>`,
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

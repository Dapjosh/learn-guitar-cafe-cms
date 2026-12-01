import { NextRequest } from 'next/server';
import { draftMode } from 'next/headers';
import { redirect, unstable_rethrow } from 'next/navigation';
import { redirectToPreviewURL } from '@prismicio/next';

import { createClient, repositoryName } from '../../../prismicio';

// A preview must never be answered from a cache
export const dynamic = 'force-dynamic';

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Shown instead of an error page when Prismic refuses a preview link, with the reason. */
const refused = (title: string, help: string, reason: string) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f3efe6;color:#1c1917;font-family:system-ui,sans-serif"><main style="max-width:460px;padding:24px;text-align:center"><h1 style="font-size:1.75rem">${escapeHtml(title)}</h1><p style="line-height:1.6;color:#57534e">${escapeHtml(help)}</p><p style="font-size:0.8rem;line-height:1.5;color:#78716c">Details: ${escapeHtml(reason)}</p><a href="/" style="color:#d85d18">Go to the website</a></main></body></html>`,
    { status: 410, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Check = { state: 'ok' | 'expired' | 'invalid' | 'unknown'; reason: string };

/**
 * Asks Prismic whether a preview token works. A token can be refused for a moment right after it's
 * created, and Prismic's CDN repeats an error for about 10 seconds, so this skips the CDN and retries.
 */
async function checkToken(token: string): Promise<Check> {
  let last: Check = { state: 'unknown', reason: 'not checked' };
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await wait(1200);
    try {
      const url = new URL(`https://${repositoryName}.prismic.io/api/v2/documents/search`);
      url.searchParams.set('ref', token);
      url.searchParams.set('pageSize', '1');
      url.searchParams.set('_', `${Date.now()}`);
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (response.ok) return { state: 'ok', reason: '' };
      const body = (await response.text()).slice(0, 2000);
      if (response.status === 404 && /expired/i.test(body)) last = { state: 'expired', reason: 'Prismic 404: preview token has expired' };
      else if (response.status === 400 || /api_notfound_error/.test(body)) last = { state: 'invalid', reason: `Prismic ${response.status}: not a valid preview token` };
      else last = { state: 'unknown', reason: `Prismic ${response.status}` };
      if (last.state === 'invalid') return last; // trying again won't help
    } catch (error) {
      last = { state: 'unknown', reason: error instanceof Error ? error.name : 'request failed' };
    }
  }
  return last;
}

/**
 * Starts a Prismic preview: turns on draft mode and opens the page being previewed.
 * Prismic calls this with a token and document id; the toolbar calls it with neither.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');

  if (token) {
    const check = await checkToken(token);
    if (check.state !== 'ok') {
      // Never log the token itself: it opens drafts
      console.error(`[preview] ${check.state}: ${check.reason} (repository ${repositoryName}, token length ${token.length}, has preview id ${token.includes('websitePreviewId=')})`);
    }
    if (check.state === 'expired') {
      return refused('This preview link has expired', 'Open the document in Prismic and press Preview to get a new link.', check.reason);
    }
    if (check.state === 'invalid') {
      return refused('This preview link isn’t complete', 'Open the preview from the Preview button in Prismic instead of pasting the address.', check.reason);
    }
    // "unknown": Prismic couldn't be checked, so let the preview try anyway
  }

  try {
    return await redirectToPreviewURL({ client: createClient(), request });
  } catch (error) {
    unstable_rethrow(error); // the redirect itself
    // Message only: the full error can contain draft content
    console.error('[preview] Could not find the page:', error instanceof Error ? error.message : 'unknown error');
    // The preview itself is valid (its cookie is set), so start it on the home page
    (await draftMode()).enable();
    redirect('/');
  }
}

import { NextRequest } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { redirectToPreviewURL } from '@prismicio/next';

import { createClient } from '../../../prismicio';

/** Shown instead of an error page when a preview link is old or incomplete. */
const invalidPreview = () =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Preview expired</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f3efe6;color:#1c1917;font-family:system-ui,sans-serif"><main style="max-width:420px;padding:24px;text-align:center"><h1 style="font-size:1.75rem">This preview link has expired or isn’t valid</h1><p style="line-height:1.6;color:#57534e">Open the document in Prismic and press Preview to get a new link.</p><a href="/" style="color:#d85d18">Go to the website</a></main></body></html>`,
    { status: 410, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );

/**
 * Starts a Prismic preview: turns on draft mode and opens the page being previewed.
 * Prismic calls this with a token and document id; the toolbar calls it with neither.
 */
export async function GET(request: NextRequest) {
  const client = createClient();
  const token = request.nextUrl.searchParams.get('token');

  if (token) {
    if (!token.includes('websitePreviewId=')) return invalidPreview();
    const check = new URL('documents/search', `${client.documentAPIEndpoint.replace(/\/$/, '')}/`);
    check.searchParams.set('ref', token);
    check.searchParams.set('pageSize', '1');
    const response = await fetch(check, { cache: 'no-store' });
    if (!response.ok) return invalidPreview();
  }

  try {
    return await redirectToPreviewURL({ client, request });
  } catch (error) {
    unstable_rethrow(error); // the redirect itself
    // Message only: the full error can contain draft content
    console.error('[preview] Could not start the preview:', error instanceof Error ? error.message : 'unknown error');
    return invalidPreview();
  }
}

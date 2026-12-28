import * as prismic from '@prismicio/client';
import * as prismicNext from '@prismicio/next';
import config from '../slicemachine.config.json';
import { ClientConfig } from '@prismicio/client';

/**
 * The project's Prismic repository name.
 */
export const repositoryName = process.env.NEXT_PUBLIC_PRISMIC_ENVIRONMENT || config.repositoryName;

/**
 * A list of Route Resolver objects that define how a document's `url` field is resolved.
 *
 * {@link https://prismic.io/docs/route-resolver#route-resolver}
 */
// TODO: Update the routes array to match your project's route structure.
export const routes: { type: string; path: string; uid?: string }[] = [
  // Home is a single type without a UID, so no uid condition (with one, links to Home had no address)
  { type: 'home', path: '/' },
  { type: 'page', path: '/:uid' },
  { type: 'contact', path: '/contact' },
  { type: 'blog', path: '/blog/lessons' },
  { type: 'blog_post', path: '/blog/lessons/:uid' },
  { type: 'courses_page', path: '/all-courses' },
  { type: 'my_story_page', path: '/my-story' },
  { type: 'landing_page', path: '/products/:uid' },
  { type: 'sales_page', path: '/sales/:uid' },
  { type: 'review_page', path: '/share-your-story' },
  { type: 'review_thanks_page', path: '/share-your-story/thank-you' },
  { type: 'guitar_vision_upload_page', path: '/guitar-vision/upload' },
  { type: 'settings', path: '/' },
  { type: 'navigation', path: '/' },
  { type: 'legal', path: '/legal/:uid' },
];

/**
 * How long (seconds) pages may keep using the last known Prismic version. The publish webhook
 * refreshes pages sooner; this makes sure they catch up even if the webhook is missed or
 * arrives while a page is still being built from the previous version.
 */
const VERSION_MAX_AGE = 30;

/**
 * Cached fetch for production. Prismic's `/api/v2` address says which version of the content is
 * current, so it expires quickly. Content itself is requested per version and can stay cached.
 */
const cachedFetch = async (url: string, init?: any): Promise<Response> => {
  const { searchParams, pathname, origin } = new URL(url);

  // Preview drafts change while they're being edited, so they're never cached
  if (searchParams.get('ref')?.includes('websitePreviewId=')) {
    const { next: _next, ...rest } = init || {};
    let response = await fetch(url, { ...rest, cache: 'no-store' });
    if (response.ok) return response;

    // Prismic's CDN can repeat an old error for a few seconds: ask Prismic directly
    response = await fetch(url.replace('.cdn.prismic.io/', '.prismic.io/'), { ...rest, cache: 'no-store' });
    if (response.status !== 404 && response.status !== 410) return response;

    // The preview session ended: show the published content instead of an error
    const api = await fetch(`${origin}/api/v2`, { cache: 'no-store' }).then((r) => r.json());
    const published = new URL(url);
    published.searchParams.set('ref', api.refs.find((r: any) => r.isMasterRef).ref);
    return fetch(published.toString(), { ...rest, cache: 'no-store' });
  }

  const isVersionCheck = init?.cache === 'force-cache' && pathname.replace(/\/$/, '').endsWith('/api/v2');
  if (!isVersionCheck) return fetch(url, init);
  // `cache` and `next.revalidate` can't be combined, so drop force-cache here
  const { cache: _cache, ...rest } = init;
  return fetch(url, { ...rest, next: { ...rest.next, revalidate: VERSION_MAX_AGE } });
};

/**
 * Creates a Prismic client for the project's repository. The client is used to
 * query content from the Prismic API.
 *
 * @param config - Configuration for the Prismic client.
 */
export const createClient = (config: ClientConfig = {}) => {
  const client = prismic.createClient(repositoryName, {
    routes,
    fetch: cachedFetch,
    fetchOptions:
      process.env.NODE_ENV === 'production'
        ? { next: { tags: ['prismic'] }, cache: 'force-cache' }
        : { cache: 'no-store' },
    ...config,
  } as prismic.ClientConfig);

  prismicNext.enableAutoPreviews({ client });

  return client;
};

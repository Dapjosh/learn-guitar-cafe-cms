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
const routes: prismic.ClientConfig['routes'] = [
  { type: 'home', path: '/', uid: 'home' },
  { type: 'page', path: '/:uid' },
  { type: 'contact', path: '/contact' },
  { type: 'blog_post', path: '/blog/lessons/:uid' },
  { type: 'courses_page', path: '/all-courses' },
  { type: 'my_story_page', path: '/my-story' },
  { type: 'landing_page', path: '/products/:uid' },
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
const cachedFetch = (url: string, init?: any) => {
  const isVersionCheck = init?.cache === 'force-cache' && new URL(url).pathname.replace(/\/$/, '').endsWith('/api/v2');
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

import { repositoryName, routes } from '@/prismicio';

type Doc = { id: string; type: string; uid: string | null; lang: string; data: unknown };

/** Where to look at a draft that has no page of its own. */
const SHOWN_ON: Record<string, string> = {
  footer: '/',
  navigation: '/',
  settings: '/',
  author: '/blog/lessons',
  blog_category: '/blog/lessons',
  blog_tags: '/blog/lessons',
  course: '/all-courses',
  course_category: '/all-courses',
};

/** A document's own page, from the site's routes (null when its type has none, or it has no UID yet). */
export function pageOf(doc: Pick<Doc, 'type' | 'uid'>): string | null {
  if (doc.type in SHOWN_ON) return null;
  const route = routes.find((r) => r.type === doc.type);
  if (!route) return null;
  if (!route.path.includes(':uid')) return route.path;
  return doc.uid ? route.path.replace(':uid', encodeURIComponent(doc.uid)) : null;
}

/** Reads documents straight from Prismic: no CDN, no cache, and no route lookup that could fail. */
async function readDocs(ref: string, query?: string): Promise<Doc[]> {
  const docs: Doc[] = [];
  for (let page = 1; page <= 5; page++) {
    const url = new URL(`https://${repositoryName}.prismic.io/api/v2/documents/search`);
    url.searchParams.set('ref', ref);
    url.searchParams.set('lang', '*');
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('page', String(page));
    if (query) url.searchParams.set('q', query);
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`Prismic ${res.status}`);
    const body = await res.json();
    docs.push(...(body.results || []));
    if (!body.next_page) break;
  }
  return docs;
}

async function publishedRef(): Promise<string> {
  const res = await fetch(`https://${repositoryName}.prismic.io/api/v2`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Prismic ${res.status}`);
  return (await res.json()).refs.find((r: any) => r.isMasterRef).ref;
}

const content = (doc: Doc) =>
  JSON.stringify([doc.uid, doc.data], (key, value) => (['href', 'url', 'slug', 'last_publication_date', 'first_publication_date', 'isBroken'].includes(key) && typeof value === 'string' ? undefined : value));

export type PreviewPage = { path: string | null; reason: string };

/**
 * Finds the page a preview is about: the given document, or (when there's no document id, or Prismic
 * doesn't return it) the page whose draft differs from what's published.
 */
export async function findPreviewPage(token: string, documentId: string | null): Promise<PreviewPage> {
  const notes: string[] = [];
  try {
    if (documentId && /^[\w-]{1,64}$/.test(documentId)) {
      const [doc] = await readDocs(token, `[[at(document.id,"${documentId}")]]`);
      const path = doc && (pageOf(doc) ?? SHOWN_ON[doc.type] ?? null);
      if (path) return { path, reason: `document ${doc.type}` };
      notes.push(doc ? `${doc.type} has no page${doc.uid ? '' : ' or no UID'}` : 'document not in this preview');
    } else {
      notes.push(documentId ? 'document id not valid' : 'no document id');
    }
  } catch (error) {
    notes.push(`document lookup: ${error instanceof Error ? error.message : 'failed'}`);
  }

  try {
    const [drafts, published] = await Promise.all([readDocs(token), publishedRef().then((ref) => readDocs(ref))]);
    const live = new Map(published.map((d) => [d.id, content(d)]));
    const changed = drafts.filter((d) => live.get(d.id) !== content(d));
    const withPage = changed.find((d) => pageOf(d));
    if (withPage) return { path: pageOf(withPage), reason: `${notes.join('; ')}; using changed ${withPage.type}` };
    const shown = changed.find((d) => d.type in SHOWN_ON);
    if (shown) return { path: SHOWN_ON[shown.type], reason: `${notes.join('; ')}; using changed ${shown.type}` };
    notes.push(`${changed.length} changed documents`);
  } catch (error) {
    notes.push(`comparison: ${error instanceof Error ? error.message : 'failed'}`);
  }
  return { path: null, reason: notes.join('; ') };
}

import RSS from 'rss';
import { isFilled } from '@prismicio/client';

import { createClient } from '@/prismicio';
import { getSiteUrl } from '@/utils/site-url';

const SITE_NAME = 'Learn Guitar Cafe';

/** RSS feed of the newest blog posts, linking to their real pages (/blog/lessons/...). */
export async function GET() {
  const client = createClient();
  const [site, settings, posts] = await Promise.all([
    getSiteUrl(),
    client.getSingle('settings').catch(() => null),
    client
      .getByType('blog_post', {
        pageSize: 50,
        fetchLinks: ['author.name', 'blog_category.category'],
        orderings: [
          { field: 'my.blog_post.publishing_date', direction: 'desc' },
          { field: 'document.first_publication_date', direction: 'desc' },
        ],
      })
      .then((response) => response.results)
      .catch(() => []),
  ]);

  const s = (settings?.data ?? {}) as any;
  const feed = new RSS({
    title: s.meta_title || SITE_NAME,
    description: s.meta_description || '',
    site_url: site,
    feed_url: `${site}/feed.xml`,
    copyright: `${new Date().getFullYear()} ${s.copyright_line || SITE_NAME}`,
    language: 'en',
    pubDate: new Date(),
  });

  for (const post of posts) {
    if (!post.url) continue;
    const d = post.data as any;
    const url = `${site}${post.url}`;
    const author = isFilled.contentRelationship(d.author) ? (d.author.data as any)?.name : '';
    const category = isFilled.contentRelationship(d.category) ? (d.category.data as any)?.category : '';
    feed.item({
      title: d.title || 'Untitled article',
      guid: url,
      url,
      // A post without a publishing date uses the day it was first published
      date: d.publishing_date || post.first_publication_date,
      description: d.description || '',
      author: author || SITE_NAME,
      categories: category ? [category] : [],
    });
  }

  return new Response(feed.xml({ indent: true }), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}

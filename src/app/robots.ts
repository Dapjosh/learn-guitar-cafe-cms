import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/utils/site-url';

/** AI crawlers that respect robots.txt: kept away from pages with people's own videos. */
const AI_CRAWLERS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'Applebot-Extended', 'PerplexityBot', 'CCBot', 'Bytespider', 'Meta-ExternalAgent', 'Amazonbot', 'cohere-ai'];
const PRIVATE = ['/share-your-story', '/guitar-vision/upload'];

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: [
      // Search engines may visit /share-your-story and /guitar-vision/upload only to read their "noindex" instruction
      { userAgent: '*', allow: '/', disallow: '/admin/' },
      { userAgent: AI_CRAWLERS, disallow: ['/admin/', ...PRIVATE] },
    ],
    sitemap: `${await getSiteUrl()}/sitemap.xml`,
  };
}

import process from 'process';

import { MetadataRoute } from 'next';

/** AI crawlers that respect robots.txt: kept away from pages with people's own videos. */
const AI_CRAWLERS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'Applebot-Extended', 'PerplexityBot', 'CCBot', 'Bytespider', 'Meta-ExternalAgent', 'Amazonbot', 'cohere-ai'];
const PRIVATE = ['/share-your-story'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Search engines may visit /share-your-story only to read its "noindex" instruction
      { userAgent: '*', allow: '/', disallow: '/admin/' },
      { userAgent: AI_CRAWLERS, disallow: ['/admin/', ...PRIVATE] },
    ],
    sitemap: `https://${process.env.NEXT_PUBLIC_BASE_URL}/sitemap.xml`,
  };
}

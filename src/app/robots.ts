import type { MetadataRoute } from 'next';
import { BLOCKED_CRAWLERS } from '@/lib/bot-policy';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://hbs.co.il';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Search engines and everyone else polite: the public site, minus private areas.
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/account', '/login', '/register'] },
      // AI-training and data-harvesting crawlers: nothing (the middleware also refuses them).
      { userAgent: BLOCKED_CRAWLERS, disallow: '/' },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}

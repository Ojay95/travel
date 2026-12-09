import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/admin/', '/api/'],
      },
      {
        userAgent: 'Googlebot',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Applebot-Extended',
        allow: ['/', '/seasons', '/seasons/', '/blog', '/blog/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

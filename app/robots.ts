import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/admin/', '/api/'],
      },
      {
        userAgent: 'Googlebot',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Applebot-Extended',
        allow: ['/', '/destinations', '/destinations/', '/itineraries/', '/llms.txt', '/llms-full.txt'],
        disallow: ['/admin', '/api/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

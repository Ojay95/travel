import { MetadataRoute } from 'next';
import { getDestinationsCatalog, getSiteUrl } from '@/src/lib/seo';
import { getPublishedBlogPosts } from '@/src/lib/blogFirestoreServer';
import { getPublishedSeasonalHubs } from '@/src/lib/seasonalFirestoreServer';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const destinations = getDestinationsCatalog();
  const [blogPosts, seasonalHubs] = await Promise.all([
    getPublishedBlogPosts(),
    getPublishedSeasonalHubs(),
  ]);
  const now = new Date();

  const destinationEntries: MetadataRoute.Sitemap = destinations.map((dest) => ({
    url: `${baseUrl}/destinations/${dest.id}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const blogEntries: MetadataRoute.Sitemap = blogPosts.map((post) => {
    const parsed = new Date(post.updatedAt || post.publishedAt || post.createdAt || now);
    const lastMod = Number.isNaN(parsed.getTime()) ? now : parsed;
    return {
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: lastMod,
      changeFrequency: 'weekly',
      priority: 0.85,
    };
  });

  const seasonalEntries: MetadataRoute.Sitemap = seasonalHubs.map((hub) => {
    const parsed = new Date(hub.updatedAt || hub.createdAt || now);
    const lastMod = Number.isNaN(parsed.getTime()) ? now : parsed;
    return {
      url: `${baseUrl}/seasons/${hub.slug}`,
      lastModified: lastMod,
      changeFrequency: 'weekly',
      priority: 0.88,
    };
  });

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/seasons`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.92,
    },
    {
      url: `${baseUrl}/visa`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.92,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/destinations`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/itineraries/7-days-in-japan`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/affiliate-disclosure`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  return [...staticPages, ...seasonalEntries, ...blogEntries, ...destinationEntries];
}

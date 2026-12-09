import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import BlogHubClient from '@/src/components/BlogHubClient';
import { getPublishedBlogPosts } from '@/src/lib/blogFirestoreServer';
import { getSiteUrl } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Travel Blog: Destination Guides, Budgets & Route Strategies',
  description:
    'Read neighborhood itinerary guides, shoulder-season timing insights, and realistic vacation budget breakdowns before generating your custom trip plan.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    type: 'website',
    url: `${siteUrl}/blog`,
    siteName: 'Aventtur',
    title: 'Aventtur Travel Blog: Destination Guides & Trip Budgets',
    description:
      'Neighborhood route strategies, honest daily budgets, and practical planning guides designed to turn into custom itineraries in seconds.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aventtur Travel Blog: Destination Guides & Trip Budgets',
    description:
      'Practical neighborhood itineraries and travel budget strategies from Aventtur.',
  },
};

export default async function BlogIndexPage() {
  const posts = await getPublishedBlogPosts();

  const blogSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Travel Blog',
            item: `${siteUrl}/blog`,
          },
        ],
      },
      {
        '@type': 'Blog',
        '@id': `${siteUrl}/blog#blog`,
        url: `${siteUrl}/blog`,
        name: 'Aventtur Travel Blog',
        description:
          'Editorial travel planning guides, neighborhood routes, and realistic budget breakdowns.',
        publisher: {
          '@type': 'Organization',
          name: 'Aventtur',
          url: siteUrl,
        },
        blogPost: posts.slice(0, 20).map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: `${siteUrl}/blog/${post.slug}`,
          datePublished: post.publishedAt || post.createdAt,
          dateModified: post.updatedAt || post.publishedAt || post.createdAt,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link href="/" className="flex items-center whitespace-nowrap shrink-0" aria-label="Aventtur home">
            <AventurLogo size="sm" showTagline={false} />
          </Link>

          <nav aria-label="Blog navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Trip Planner
            </Link>
            <Link href="/seasons" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Seasonal Hubs
            </Link>
            <Link href="/visa" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Visa Explorer
            </Link>
            <Link href="/destinations" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Destination Guides
            </Link>
            <Link href="/blog" className="text-slate-950 font-semibold whitespace-nowrap shrink-0">
              Blog
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              href="/?q=Plan%20a%20custom%20vacation"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open AI Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Editorial Masthead */}
        <section className="space-y-3 border-b border-slate-200 pb-8">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
            <Link href="/" className="hover:text-blue-600 font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold">Travel Blog</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-950 text-balance max-w-3xl">
            Field Guides, Neighborhood Routes &amp; Honest Trip Budgets
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Practical strategies for timing your flight, grouping walkable districts, and matching nightly stay costs to your vacation budget—ready to launch into Aventtur&apos;s itinerary builder in one click.
          </p>
        </section>

        <BlogHubClient posts={posts} />
      </main>

      <SiteFooter />
    </div>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Compass, MapPin } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import BlogMarkdown from '@/src/components/BlogMarkdown';
import BlogCoverImage from '@/src/components/BlogCoverImage';
import {
  getPublishedBlogPostBySlug,
  getPublishedBlogPosts,
} from '@/src/lib/blogFirestoreServer';
import { getSiteUrl } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();

function toAbsoluteUrl(urlOrPath: string): string | undefined {
  if (!urlOrPath) return undefined;
  if (urlOrPath.startsWith('https://') || urlOrPath.startsWith('http://')) {
    return urlOrPath;
  }
  if (urlOrPath.startsWith('/')) {
    return `${siteUrl}${urlOrPath}`;
  }
  return undefined;
}

function formatPubDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return 'Editorial Guide';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);

  if (!post) {
    return {
      title: 'Article Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = (post.seoTitle || post.title).slice(0, 160);
  const description = (post.seoDescription || post.excerpt || post.title).slice(0, 160);
  const imageUrl = toAbsoluteUrl(post.coverImageUrl);

  return {
    title,
    description,
    keywords: post.tags,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      url: `${siteUrl}/blog/${post.slug}`,
      siteName: 'Aventtur',
      title: `${title} | Aventtur`,
      description,
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt || post.publishedAt || post.createdAt,
      authors: [post.authorName || 'Aventtur Editorial'],
      section: post.category,
      tags: post.tags,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: post.coverImageAlt || post.title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Aventtur`,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const allPosts = await getPublishedBlogPosts();
  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const imageUrl = toAbsoluteUrl(post.coverImageUrl);
  const cityShort = post.featuredDestination
    ? post.featuredDestination.split(',')[0].trim()
    : '';
  const plannerHref = post.featuredDestination
    ? `/?destination=${encodeURIComponent(post.featuredDestination)}`
    : '/?q=Plan%20a%20custom%20vacation';

  const articleStructuredData = {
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
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: `${siteUrl}/blog/${post.slug}`,
          },
        ],
      },
      {
        '@type': 'BlogPosting',
        '@id': `${siteUrl}/blog/${post.slug}#article`,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${siteUrl}/blog/${post.slug}`,
        },
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        image: imageUrl ? [imageUrl] : undefined,
        datePublished: post.publishedAt || post.createdAt,
        dateModified: post.updatedAt || post.publishedAt || post.createdAt,
        articleSection: post.category,
        keywords: post.tags.join(', '),
        author: {
          '@type': 'Organization',
          name: post.authorName || 'Aventtur Editorial',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Aventtur',
          url: siteUrl,
          logo: {
            '@type': 'ImageObject',
            url: `${siteUrl}/favicon.png`,
          },
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleStructuredData) }}
      />

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link href="/" className="flex items-center whitespace-nowrap shrink-0" aria-label="Aventtur home">
            <AventurLogo size="sm" showTagline={false} />
          </Link>

          <nav aria-label="Article navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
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
            <Link href="/blog" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Blog
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              href={plannerHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>{cityShort ? `Plan ${cityShort} Trip` : 'Plan a Trip'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-blue-600 font-medium">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog" className="hover:text-blue-600 font-medium">
            Travel Blog
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-semibold truncate max-w-md">{post.title}</span>
        </nav>

        {/* Article Header */}
        <article className="space-y-8">
          <header className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-blue-700">{post.category}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={post.publishedAt || post.createdAt}>
                {formatPubDate(post.publishedAt || post.createdAt)}
              </time>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{post.readingTimeMinutes} min read</span>
              <span aria-hidden="true">·</span>
              <span>By {post.authorName || 'Aventtur Editorial'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-950 text-balance leading-[1.12]">
              {post.title}
            </h1>

            {post.excerpt && (
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                {post.excerpt}
              </p>
            )}
          </header>

          {/* Editorial Cover Image */}
          <figure className="space-y-2">
            <div className="aspect-video max-h-[520px] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <BlogCoverImage
                src={post.coverImageUrl}
                alt={post.coverImageAlt || post.title}
                title={post.title}
                category={post.category}
              />
            </div>
            {post.coverImageAlt && (
              <figcaption className="text-xs text-slate-500 italic">
                {post.coverImageAlt}
              </figcaption>
            )}
          </figure>

          {/* Asymmetric Reading Canvas + Planner CTA Margin Column */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-2">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
              <div className="max-w-[68ch]">
                <BlogMarkdown content={post.contentMarkdown} />
              </div>

              {post.tags.length > 0 && (
                <div className="mt-8 pt-6 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-700">Topics:</span>
                  {post.tags.map((tag, idx) => (
                    <React.Fragment key={tag}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{tag}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Margin Planner Conversion Card */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Interactive Trip Builder</span>
                </div>

                <h2 className="text-lg font-display font-bold text-slate-950 text-balance">
                  {cityShort
                    ? `Turn this ${cityShort} guide into your custom itinerary`
                    : 'Build a personalized day-by-day vacation itinerary'}
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Enter your departure airport, travel dates, and budget tier. Aventtur clusters daily stops by neighborhood and compares Budget, Midrange, and Luxury stays.
                </p>

                <Link
                  href={plannerHref}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  <span>
                    {cityShort ? `Plan ${cityShort} Trip` : 'Start Planning Free'}
                  </span>
                </Link>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Cost breakdowns are planning estimates. Verify live rates directly with travel partners before booking.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-semibold text-slate-900">Explore Destination Hubs</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Compare shoulder seasons, estimated flights, and hotel ranges across our curated city guides.
                </p>
                <Link
                  href="/destinations"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <span>Browse All Destination Guides</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </aside>
          </div>
        </article>

        {/* Bottom Reader Conversion Banner */}
        <section className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-display font-bold text-balance">
              {cityShort
                ? `Ready to map out your ${cityShort} dates?`
                : 'Ready to turn research into a day-by-day route?'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Generate a tailored itinerary in seconds with neighborhood pacing, hotel tiers, and exportable offline plans.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Articles</span>
            </Link>
            <Link
              href={plannerHref}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <span>{cityShort ? `Plan ${cityShort} Now` : 'Open Trip Planner'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Related Blog Posts */}
        {relatedPosts.length > 0 && (
          <section aria-labelledby="more-articles-heading" className="space-y-4">
            <h2 id="more-articles-heading" className="text-lg font-display font-bold text-slate-950">
              More Travel Planning Guides
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/blog/${rel.slug}`}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 space-y-2 transition-colors"
                >
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="font-medium text-blue-700">{rel.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{rel.readingTimeMinutes} min read</span>
                  </div>
                  <div className="text-base font-display font-bold text-slate-950 leading-snug">
                    {rel.title}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">{rel.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import SeasonsHubClient from '@/src/components/SeasonsHubClient';
import { getPublishedSeasonalHubs } from '@/src/lib/seasonalFirestoreServer';
import { getSiteUrl } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Global Seasonal Travel Hubs: Detty December, Sakura, Songkran & More',
  description:
    'Plan around the world’s defining cultural travel waves—from Detty December in Lagos and Accra to Japan Sakura, Thailand Songkran, and European Christmas Markets.',
  alternates: {
    canonical: '/seasons',
  },
  openGraph: {
    type: 'website',
    url: `${siteUrl}/seasons`,
    siteName: 'Aventtur',
    title: 'Global Seasonal Travel Hubs | Aventtur',
    description:
      'Booking timelines, neighborhood bases, arrival playbooks, and trip budgets for iconic cultural travel seasons across Africa, Asia, Europe, and the Americas.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Global Seasonal Travel Hubs | Aventtur',
    description:
      'Explore booking windows, local logistics, and AI itinerary starters for iconic global travel seasons.',
  },
};

export default async function SeasonsDirectoryPage() {
  const hubs = await getPublishedSeasonalHubs();

  const seasonsSchema = {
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
            name: 'Seasonal Travel Hubs',
            item: `${siteUrl}/seasons`,
          },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Global Seasonal Travel Hubs',
        itemListElement: hubs.map((hub, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: hub.title,
          url: `${siteUrl}/seasons/${hub.slug}`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seasonsSchema) }}
      />

      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link href="/" className="flex items-center whitespace-nowrap shrink-0" aria-label="Aventtur home">
            <AventurLogo size="sm" showTagline={false} />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Trip Planner
            </Link>
            <Link href="/seasons" className="text-slate-950 font-semibold whitespace-nowrap shrink-0">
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
              href="/?q=Plan%20a%20seasonal%20cultural%20trip"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open AI Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <section className="space-y-3 border-b border-slate-200 pb-8">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
            <Link href="/" className="hover:text-blue-600 font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold">Seasonal Travel Hubs</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-950 text-balance max-w-4xl">
            Global Seasonal Travel Hubs: Timing, Neighborhoods &amp; Arrival Playbooks
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Built around real annual travel waves—from Detty December across Lagos and Accra to Japan Sakura, Thailand Songkran, European Christmas Markets, and Rio Carnival. Pick a season below to inspect booking windows, logistics, and generate your route in one click.
          </p>
        </section>

        <SeasonsHubClient hubs={hubs} />
      </main>

      <SiteFooter />
    </div>
  );
}

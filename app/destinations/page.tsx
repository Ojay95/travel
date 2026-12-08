import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calendar, Compass, DollarSign, MapPin } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import { getDestinationsCatalog, getSiteUrl } from '@/src/lib/seo';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Curated Global Travel Guides & Budget Estimates',
  description:
    'Explore curated travel guides with best seasons, flight price ranges, and Budget to Luxury stay estimates across Asia, Europe, Africa, and the Americas.',
  alternates: {
    canonical: '/destinations',
  },
  openGraph: {
    title: 'Curated Global Travel Guides & Budget Estimates | Aventtur',
    description:
      'Compare best travel seasons, flight ranges, and hotel tiers for top global destinations before building your AI itinerary.',
    url: `${siteUrl}/destinations`,
    type: 'website',
  },
};

export default function DestinationsHubPage() {
  const destinations = getDestinationsCatalog();

  const itemListSchema = {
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
            name: 'Destinations',
            item: `${siteUrl}/destinations`,
          },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Aventtur Curated Travel Destinations',
        numberOfItems: destinations.length,
        itemListElement: destinations.map((dest, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${dest.name}, ${dest.country}`,
          url: `${siteUrl}/destinations/${dest.id}`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <AventurLogo size="sm" showTagline={true} />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/?q=Plan%20a%20custom%20vacation"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
            >
              <span>Open AI Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
          <Link href="/" className="hover:text-blue-600 font-medium">
            Home
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">Destination Guides</span>
        </nav>

        {/* Hero Heading */}
        <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-8 md:p-12 shadow-xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-300 text-xs font-semibold">
            <Compass className="w-3.5 h-3.5" />
            <span>Curated Travel Intelligence</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight">
            Global Destination Guides &amp; Trip Budgets
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            Compare shoulder-season windows, round-trip flight ranges, airport transit tips, and Budget to Luxury hotel rates across Aventtur&apos;s curated worldwide travel hubs.
          </p>
        </section>

        {/* Destination Cards Grid */}
        <section aria-label="Curated destinations directory" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.map((dest) => {
            const minHotel = Math.min(...dest.recommendedHotels.map((h) => h.costPerNight));
            const maxHotel = Math.max(...dest.recommendedHotels.map((h) => h.costPerNight));

            return (
              <article
                key={dest.id}
                className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 font-mono">
                      {dest.region} • {dest.country}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      ${dest.estimatedFlightCost.minPrice}–${dest.estimatedFlightCost.maxPrice} flights
                    </span>
                  </div>

                  <h2 className="text-xl font-display font-extrabold text-slate-900">
                    <Link href={`/destinations/${dest.id}`} className="hover:text-blue-600 transition-colors">
                      {dest.name} Travel Guide
                    </Link>
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {dest.tagline}
                  </p>

                  <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-100">
                    <div className="flex items-start gap-2">
                      <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-800">Best Season:</strong> {dest.bestSeason}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-800">Hotels:</strong> ${minHotel}–${maxHotel} / night
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{dest.localVibe}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Link
                    href={`/destinations/${dest.id}`}
                    className="flex-1 py-2.5 px-3 bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl text-center transition-colors"
                  >
                    Read Full Guide
                  </Link>
                  <Link
                    href={`/?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
                    className="py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-xl transition-colors"
                  >
                    Plan AI Trip
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

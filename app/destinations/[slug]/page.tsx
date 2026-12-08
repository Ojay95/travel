import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  DollarSign,
  HelpCircle,
  Hotel,
  MapPin,
  Plane,
  Sparkles,
} from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import {
  getDestinationBySlug,
  getDestinationFaqs,
  getDestinationsCatalog,
  getSiteUrl,
} from '@/src/lib/seo';

const siteUrl = getSiteUrl();

export function generateStaticParams() {
  return getDestinationsCatalog().map((dest) => ({
    slug: dest.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dest = getDestinationBySlug(slug);

  if (!dest) {
    return {
      title: 'Destination Guide Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = `${dest.name}, ${dest.country} Travel Guide & Costs`;
  const description = `Plan ${dest.name}, ${dest.country} with Aventtur. Best season (${dest.bestSeason}), flights ($${dest.estimatedFlightCost.minPrice}–$${dest.estimatedFlightCost.maxPrice}), and Budget to Luxury hotels.`;

  return {
    title,
    description: description.slice(0, 160),
    alternates: {
      canonical: `/destinations/${dest.id}`,
    },
    openGraph: {
      type: 'article',
      url: `${siteUrl}/destinations/${dest.id}`,
      siteName: 'Aventtur',
      title: `${title} | Aventtur`,
      description: description.slice(0, 160),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Aventtur`,
      description: description.slice(0, 160),
    },
  };
}

export default async function DestinationGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dest = getDestinationBySlug(slug);

  if (!dest) {
    notFound();
  }

  const faqs = getDestinationFaqs(dest);
  const otherDestinations = getDestinationsCatalog()
    .filter((d) => d.id !== dest.id)
    .slice(0, 3);

  const minHotel = Math.min(...dest.recommendedHotels.map((h) => h.costPerNight));
  const maxHotel = Math.max(...dest.recommendedHotels.map((h) => h.costPerNight));

  const structuredData = {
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
          {
            '@type': 'ListItem',
            position: 3,
            name: `${dest.name}, ${dest.country}`,
            item: `${siteUrl}/destinations/${dest.id}`,
          },
        ],
      },
      {
        '@type': 'TouristDestination',
        name: `${dest.name}, ${dest.country}`,
        description: dest.description,
        url: `${siteUrl}/destinations/${dest.id}`,
        touristType: dest.whyItFits,
        containedInPlace: {
          '@type': 'Country',
          name: dest.country,
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <AventurLogo size="sm" showTagline={true} />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/destinations"
              className="hidden sm:inline-flex text-xs font-semibold text-slate-600 hover:text-blue-600"
            >
              All Guides
            </Link>
            <Link
              href={`/?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
            >
              <span>Plan {dest.name} Trip</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
          <Link href="/" className="hover:text-blue-600 font-medium">
            Home
          </Link>
          <span>/</span>
          <Link href="/destinations" className="hover:text-blue-600 font-medium">
            Destinations
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">
            {dest.name}, {dest.country}
          </span>
        </nav>

        {/* Hero */}
        <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-8 md:p-10 shadow-xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold uppercase">
              {dest.region}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold">
              ${dest.estimatedFlightCost.minPrice}–${dest.estimatedFlightCost.maxPrice} Round-Trip Flights
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight">
            {dest.name}, {dest.country}: AI Travel Guide &amp; Budget Planner
          </h1>

          <p className="text-base text-slate-200 max-w-3xl leading-relaxed">
            {dest.tagline}
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href={`/?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Custom {dest.name} Itinerary</span>
            </Link>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Browse All Destinations</span>
            </Link>
          </div>
        </section>

        {/* AEO / AI GEO Quick-Answer Fact Card */}
        <section
          aria-labelledby="quick-facts-heading"
          className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2 text-blue-600">
            <Compass className="w-5 h-5" />
            <h2 id="quick-facts-heading" className="text-lg font-display font-extrabold text-slate-900">
              {dest.name} Trip Overview &amp; Key Facts
            </h2>
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            {dest.description} {dest.whyItFits}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-blue-600 font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>Best Time to Visit</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">{dest.bestSeason}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-600 font-mono">
                <Plane className="w-3.5 h-3.5" />
                <span>Estimated Flight Cost</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                ${dest.estimatedFlightCost.minPrice} – ${dest.estimatedFlightCost.maxPrice} USD
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-600 font-mono">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Nightly Stay Range</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                ${minHotel} – ${maxHotel} / night
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs sm:text-sm text-slate-700 space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Local Vibe &amp; Insider Transit Tip</span>
            </div>
            <p>
              <strong>Atmosphere:</strong> {dest.localVibe}
            </p>
            <p>
              <strong>Transit Advice:</strong> {dest.estimatedFlightCost.advice}
            </p>
          </div>
        </section>

        {/* Structured Cost Comparison Table for GEO & Featured Snippets */}
        <section
          aria-labelledby="hotels-heading"
          className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2">
            <Hotel className="w-5 h-5 text-blue-600" />
            <h2 id="hotels-heading" className="text-xl font-display font-extrabold text-slate-900">
              Recommended {dest.name} Accommodations by Budget Tier
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-mono text-[11px]">
                  <th className="py-3 pr-4">Tier</th>
                  <th className="py-3 pr-4">Property</th>
                  <th className="py-3 pr-4">Est. Nightly Rate</th>
                  <th className="py-3">Highlights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dest.recommendedHotels.map((hotel) => (
                  <tr key={hotel.name} className="align-top">
                    <td className="py-4 pr-4 font-bold uppercase font-mono text-blue-700">
                      {hotel.tier}
                    </td>
                    <td className="py-4 pr-4">
                      <div className="font-bold text-slate-900">{hotel.name}</div>
                      <p className="text-xs text-slate-600 mt-1 max-w-md">{hotel.description}</p>
                    </td>
                    <td className="py-4 pr-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                      ~${hotel.costPerNight} / night
                    </td>
                    <td className="py-4">
                      <ul className="space-y-1">
                        {hotel.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-1.5 text-xs text-slate-600">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* AEO FAQ Section */}
        <section
          aria-labelledby="dest-faq-heading"
          className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <h2 id="dest-faq-heading" className="text-xl font-display font-extrabold text-slate-900">
              {dest.name} Travel Planning FAQs
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <h3 className="text-sm sm:text-base font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Destinations Internal Linking */}
        <section aria-labelledby="related-heading" className="space-y-4">
          <h2 id="related-heading" className="text-lg font-display font-extrabold text-slate-900">
            Explore More Destinations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {otherDestinations.map((rel) => (
              <Link
                key={rel.id}
                href={`/destinations/${rel.id}`}
                className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-5 shadow-xs transition-all space-y-1.5"
              >
                <div className="text-[11px] font-mono font-bold uppercase text-blue-600">
                  {rel.country}
                </div>
                <div className="text-base font-bold text-slate-900">{rel.name} Travel Guide</div>
                <p className="text-xs text-slate-600 line-clamp-2">{rel.tagline}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

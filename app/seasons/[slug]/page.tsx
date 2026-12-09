import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  HelpCircle,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import BlogCoverImage from '@/src/components/BlogCoverImage';
import {
  getPublishedSeasonalHubBySlug,
  getPublishedSeasonalHubs,
} from '@/src/lib/seasonalFirestoreServer';
import { formatMonthsList, getSeasonProximityLabel } from '@/src/lib/seasonalSeed';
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hub = await getPublishedSeasonalHubBySlug(slug);

  if (!hub) {
    return {
      title: 'Seasonal Hub Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = hub.title.slice(0, 160);
  const description = (hub.tagline || hub.overview || hub.title).slice(0, 160);
  const imageUrl = toAbsoluteUrl(hub.coverImageUrl);

  return {
    title,
    description,
    keywords: [
      hub.seasonTag,
      hub.countries,
      hub.featuredDestination,
      hub.region,
      'seasonal travel guide',
      'travel planning',
    ],
    alternates: {
      canonical: `/seasons/${hub.slug}`,
    },
    openGraph: {
      type: 'article',
      url: `${siteUrl}/seasons/${hub.slug}`,
      siteName: 'Aventtur',
      title: `${title} | Aventtur`,
      description,
      publishedTime: hub.createdAt,
      modifiedTime: hub.updatedAt || hub.createdAt,
      section: `${hub.region} Seasonal Travel`,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: hub.coverImageAlt || hub.title,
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

export default async function SeasonalHubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hub = await getPublishedSeasonalHubBySlug(slug);

  if (!hub) {
    notFound();
  }

  const allHubs = await getPublishedSeasonalHubs();
  const relatedHubs = allHubs.filter((h) => h.slug !== hub.slug).slice(0, 3);
  const imageUrl = toAbsoluteUrl(hub.coverImageUrl);
  const cityShort = hub.featuredDestination
    ? hub.featuredDestination.split(',')[0].trim()
    : hub.countries;

  const plannerHref = `/?destination=${encodeURIComponent(
    hub.featuredDestination
  )}&season=${encodeURIComponent(hub.seasonTag)}&days=${hub.plannerSuggestedDays}`;

  const proximityLabel = getSeasonProximityLabel(hub.peakMonths);
  const peakMonthsLabel = formatMonthsList(hub.peakMonths);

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
            name: 'Seasonal Travel Hubs',
            item: `${siteUrl}/seasons`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: hub.seasonTag,
            item: `${siteUrl}/seasons/${hub.slug}`,
          },
        ],
      },
      {
        '@type': 'Article',
        '@id': `${siteUrl}/seasons/${hub.slug}#article`,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${siteUrl}/seasons/${hub.slug}`,
        },
        headline: hub.title,
        description: hub.tagline,
        image: imageUrl ? [imageUrl] : undefined,
        datePublished: hub.createdAt,
        dateModified: hub.updatedAt || hub.createdAt,
        articleSection: `${hub.region} Seasonal Travel`,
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
      ...(hub.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: hub.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="flex items-center whitespace-nowrap shrink-0"
            aria-label="Aventtur home"
          >
            <AventurLogo size="sm" showTagline={false} />
          </Link>

          <nav
            aria-label="Seasonal hub navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <Link href="/" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Trip Planner
            </Link>
            <Link href="/seasons" className="text-slate-950 font-semibold whitespace-nowrap shrink-0">
              Seasonal Hubs
            </Link>
            <Link href="/visa" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Visa Explorer
            </Link>
            <Link
              href="/destinations"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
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
              <span>Plan {cityShort} Trip</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-blue-600 font-medium">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/seasons" className="hover:text-blue-600 font-medium">
            Seasonal Hubs
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-semibold truncate max-w-md">{hub.seasonTag}</span>
        </nav>

        {/* Hero Section */}
        <section className="space-y-8">
          <div className="max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-blue-700">{hub.seasonTag}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{hub.region}</span>
              <span aria-hidden="true">·</span>
              <span>{hub.countries}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">{proximityLabel}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-950 text-balance leading-[1.12]">
              {hub.title}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              {hub.tagline}
            </p>
          </div>

          <figure className="space-y-2">
            <div className="aspect-video max-h-[520px] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <BlogCoverImage
                src={hub.coverImageUrl}
                alt={hub.coverImageAlt || hub.title}
                title={hub.seasonTag}
                category={`${hub.region} · ${hub.countries}`}
                className="w-full h-full object-cover"
              />
            </div>
            {hub.coverImageAlt && (
              <figcaption className="text-xs text-slate-500 italic">{hub.coverImageAlt}</figcaption>
            )}
          </figure>

          {/* Key Planning Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Peak Season Window</span>
              </div>
              <div className="text-sm font-bold text-slate-950">{hub.peakWindowLabel}</div>
              <div className="text-xs text-slate-500">Peak months: {peakMonthsLabel}</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Best Booking Window</span>
              </div>
              <div className="text-sm font-bold text-slate-950">{hub.bestBookingWindow}</div>
              <div className="text-xs text-slate-500">Reserve stays ahead of surge pricing</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span>Primary Hub Base</span>
              </div>
              <div className="text-sm font-bold text-slate-950">{hub.featuredDestination}</div>
              <div className="text-xs text-slate-500">{hub.countries}</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-indigo-600" />
                <span>Suggested Pacing</span>
              </div>
              <div className="text-sm font-bold text-slate-950 tabular-nums">
                {hub.plannerSuggestedDays} Days / {Math.max(1, hub.plannerSuggestedDays - 1)} Nights
              </div>
              <div className="text-xs text-slate-500">Ready to customize in planner</div>
            </div>
          </div>
        </section>

        {/* Main Content Grid + Sidebar Planner CTA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-8">
            {/* Overview & Highlights */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-950">
                  Why Travelers Plan Around {hub.seasonTag}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                  {hub.overview}
                </p>
              </div>

              {hub.highlights.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Signature Seasonal Highlights</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {hub.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-3"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Booking & Rate Timeline */}
            {hub.bookingTimeline.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-xl font-display font-bold text-slate-950">
                    Booking Timeline &amp; Rate Surges
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    How flight availability and nightly lodging tiers typically tighten approaching peak dates.
                  </p>
                </div>

                <div className="space-y-3">
                  {hub.bookingTimeline.map((step, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-950">{step.phase}</span>
                        <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-lg">
                          {step.timing}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.advice}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Neighborhood Bases */}
            {hub.neighborhoods.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-xl font-display font-bold text-slate-950">
                    Best Neighborhoods to Stay
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Choose bases that balance festival access, commute times, and comfortable sleep.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hub.neighborhoods.map((hood, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 bg-white"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-slate-950">{hood.name}</h3>
                            <p className="text-xs text-blue-700 font-medium">{hood.city}</p>
                          </div>
                          {hood.nightlyTierEstimate && (
                            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg tabular-nums shrink-0">
                              {hood.nightlyTierEstimate}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{hood.vibe}</p>
                      </div>

                      {hood.bestFor && (
                        <div className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">Best for: </span>
                          {hood.bestFor}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Logistics Playbook */}
            {hub.logisticsPlaybook.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <h2 className="text-xl font-display font-bold text-slate-950">
                    On-the-Ground Logistics Playbook
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hub.logisticsPlaybook.map((tip, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-1.5"
                    >
                      <h3 className="text-sm font-bold text-slate-900">{tip.topic}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{tip.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Realistic Budget Tiers */}
            {hub.budgetTiers.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-blue-600 shrink-0" />
                    <h2 className="text-xl font-display font-bold text-slate-950">
                      Typical Seasonal Budget Tiers
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500">
                    Indicative planning ranges during peak seasonal weeks—verify live rates directly with airlines and stays before booking.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {hub.budgetTiers.map((tier, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60"
                    >
                      <h3 className="text-sm font-bold text-slate-950">{tier.tier}</h3>
                      <div className="space-y-2 text-xs">
                        <div>
                          <div className="text-slate-400 font-medium">Nightly Stay</div>
                          <div className="font-semibold text-slate-800">{tier.nightlyStay}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-medium">Daily Food &amp; Transit</div>
                          <div className="font-semibold text-slate-800">{tier.dailyFoodTransit}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 font-medium">Events &amp; Extras</div>
                          <div className="font-semibold text-slate-800">{tier.eventExtras}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FAQs */}
            {hub.faqs.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-blue-600 shrink-0" />
                  <h2 className="text-xl font-display font-bold text-slate-950">
                    Frequently Asked Questions
                  </h2>
                </div>

                <div className="space-y-3">
                  {hub.faqs.map((faq, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Sidebar Conversion Column */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Seasonal Trip Builder</span>
              </div>

              <h2 className="text-lg font-display font-bold text-slate-950 text-balance">
                Build your {hub.plannerSuggestedDays}-day {hub.seasonTag} itinerary
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Launch the planner pre-configured for {hub.featuredDestination} with {hub.seasonTag} pacing, airport buffers, and Budget vs. Luxury lodging comparisons.
              </p>

              <Link
                href={plannerHref}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                <span>Generate {cityShort} Itinerary</span>
              </Link>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Cost figures are planning estimates, not live quotes. Confirm schedules, event passes, and visa rules before departing.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">Explore More Regions</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Compare peak cultural travel windows across Africa, Asia, Europe, and the Americas.
              </p>
              <Link
                href="/seasons"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                <span>View All Seasonal Hubs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Bottom CTA Banner */}
        <section className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-display font-bold text-balance">
              Ready to plan your {hub.seasonTag} dates in {cityShort}?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Generate an editable day-by-day route tailored to your departure airport, travel style, and budget tier in seconds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/seasons"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Seasons</span>
            </Link>
            <Link
              href={plannerHref}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Open {hub.seasonTag} Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Related Seasonal Hubs */}
        {relatedHubs.length > 0 && (
          <section aria-labelledby="related-seasons-heading" className="space-y-4">
            <h2 id="related-seasons-heading" className="text-lg font-display font-bold text-slate-950">
              More Global Seasonal Travel Hubs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedHubs.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/seasons/${rel.slug}`}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl overflow-hidden flex flex-col transition-colors group"
                >
                  <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                    <BlogCoverImage
                      src={rel.coverImageUrl}
                      alt={rel.coverImageAlt || rel.title}
                      title={rel.seasonTag}
                      category={`${rel.region} · ${rel.countries}`}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-blue-700">{rel.seasonTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rel.countries}</span>
                    </div>
                    <div className="text-sm font-display font-bold text-slate-950 leading-snug">
                      {rel.featuredDestination} ({rel.peakWindowLabel})
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{rel.tagline}</p>
                  </div>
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

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Compass,
  DollarSign,
  ExternalLink,
  MapPin,
  Plane,
  Sparkles,
  Utensils,
} from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';
import { getSiteUrl } from '@/src/lib/seo';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: '7 Days in Japan Sample Itinerary & Budget Estimates',
  description:
    'Explore a sample 7-day Japan itinerary across Tokyo, Kyoto, and Osaka with estimated costs and a one-click AI trip customization link.',
  alternates: {
    canonical: '/itineraries/7-days-in-japan',
  },
  openGraph: {
    type: 'article',
    url: `${siteUrl}/itineraries/7-days-in-japan`,
    siteName: 'Aventtur',
    title: '7 Days in Japan Sample Itinerary & Budget Estimates | Aventtur',
    description:
      'Day-by-day sample Japan itinerary covering Tokyo, Kyoto, and Osaka with flight and lodging budget estimates.',
  },
  twitter: {
    card: 'summary_large_image',
    title: '7 Days in Japan Sample Itinerary & Budget Estimates | Aventtur',
    description:
      'Day-by-day sample Japan itinerary covering Tokyo, Kyoto, and Osaka with flight and lodging budget estimates.',
  },
};

const SAMPLE_DAYS = [
  {
    day: 1,
    city: 'Tokyo',
    title: 'Arrival in Tokyo & Shinjuku Evening Walk',
    morning: 'Arrive at Narita or Haneda Airport, pick up an IC transit card, and transfer to your hotel.',
    afternoon: 'Stroll Shinjuku Gyoen or explore nearby neighborhood cafés to adjust to local time.',
    evening: 'Dinner along Omoide Yokocho or Kabukicho and city views from the Tokyo Metropolitan Government observation deck.',
    food: 'Shio ramen or yakitori skewers in Shinjuku.',
  },
  {
    day: 2,
    city: 'Tokyo',
    title: 'Asakusa Temples & Shibuya Crossing',
    morning: 'Visit Senso-ji Temple early and browse Nakamise shopping street.',
    afternoon: 'Walk Meiji Jingu Shrine in Yoyogi Park and explore Harajuku side streets.',
    evening: 'See Shibuya Crossing at dusk and enjoy dinner in Shibuya or Ebisu.',
    food: 'Tempura set lunch and matcha sweets.',
  },
  {
    day: 3,
    city: 'Tokyo → Kyoto',
    title: 'Shinkansen to Kyoto & Gion Streets',
    morning: 'Take the Tokaido Shinkansen bullet train from Tokyo Station to Kyoto Station.',
    afternoon: 'Visit Nishiki Market for local snacks and stroll Pontocho Alley.',
    evening: 'Walk the historic wooden lanes of Gion and Kiyomizu-dera approaches.',
    food: 'Kyoto-style oden, yuba (tofu skin), and roasted hojicha tea.',
  },
  {
    day: 4,
    city: 'Kyoto',
    title: 'Arashiyama Bamboo Grove & Tenryu-ji',
    morning: 'Arrive early at the Arashiyama Bamboo Grove and tour Tenryu-ji Temple gardens.',
    afternoon: 'Cross Togetsukyo Bridge and enjoy riverside views or Kinkaku-ji (Golden Pavilion).',
    evening: 'Relaxed dinner in central Kyoto near Kawaramachi.',
    food: 'Uji matcha desserts and handmade soba noodles.',
  },
  {
    day: 5,
    city: 'Kyoto',
    title: 'Fushimi Inari Shrine & Higashiyama',
    morning: 'Hike the vermilion torii gate trails of Fushimi Inari Taisha.',
    afternoon: 'Explore Sanjusangendo Hall and Nanzen-ji aqueduct grounds.',
    evening: 'Sunset walk along the Philosopher’s Path or Kamogawa River.',
    food: 'Kaiseki tasting or katsu curry.',
  },
  {
    day: 6,
    city: 'Kyoto → Osaka',
    title: 'Nara Day Stop & Dotonbori Food Night',
    morning: 'Ride the short train south to Nara Park and Todai-ji Great Buddha Hall.',
    afternoon: 'Continue to Osaka, check in, and visit Osaka Castle Park.',
    evening: 'Explore the neon canals of Dotonbori and Kuromon food stalls.',
    food: 'Takoyaki octopus balls and savory okonomiyaki.',
  },
  {
    day: 7,
    city: 'Osaka / Departure',
    title: 'Morning Market & Return Flight',
    morning: 'Pick up souvenirs in Namba or Shinsaibashi.',
    afternoon: 'Transfer to Kansai International Airport (KIX) or return to Tokyo by Shinkansen for departure.',
    evening: 'Depart Japan.',
    food: 'Japanese convenience store breakfast and coffee.',
  },
];

export default function SevenDaysInJapanPage() {
  const tripSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Destinations', item: `${siteUrl}/destinations` },
          {
            '@type': 'ListItem',
            position: 3,
            name: '7 Days in Japan Sample Itinerary',
            item: `${siteUrl}/itineraries/7-days-in-japan`,
          },
        ],
      },
      {
        '@type': 'TouristTrip',
        name: '7 Days in Japan Sample Itinerary (Tokyo, Kyoto, Osaka)',
        description:
          'A sample 7-day route through Tokyo, Kyoto, and Osaka generated as an example by Aventtur.',
        touristType: 'Cultural & Food Travelers',
        itinerary: {
          '@type': 'ItemList',
          numberOfItems: SAMPLE_DAYS.length,
          itemListElement: SAMPLE_DAYS.map((d) => ({
            '@type': 'ListItem',
            position: d.day,
            name: `Day ${d.day} (${d.city}): ${d.title}`,
          })),
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(tripSchema) }}
      />

      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <AventurLogo size="sm" showTagline={true} />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/destinations/kyoto-japan"
              className="hidden sm:inline-flex text-xs font-semibold text-slate-600 hover:text-blue-600"
            >
              Kyoto Guide
            </Link>
            <Link
              href="/?destination=Kyoto%2C%20Japan"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
            >
              <span>Customize in Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
          <Link href="/" className="hover:text-blue-600 font-medium">
            Home
          </Link>
          <span>/</span>
          <Link href="/destinations" className="hover:text-blue-600 font-medium">
            Destinations
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">7 Days in Japan</span>
        </nav>

        <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-8 md:p-10 shadow-xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold">
              Sample itinerary
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-mono">
              Tokyo • Kyoto • Osaka
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight">
            7 Days in Japan: Sample Route &amp; Cost Overview
          </h1>

          <p className="text-base text-slate-200 max-w-3xl leading-relaxed">
            This sample week connects Tokyo, Kyoto, and Osaka by Shinkansen rail. Use it as inspiration or open it in the Aventtur AI planner to tailor dates, departure airport, and hotel tier to your budget.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/?destination=Kyoto%2C%20Japan"
              className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Your Custom Japan Plan</span>
            </Link>
            <Link
              href="/destinations/kyoto-japan"
              className="inline-flex items-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kyoto Cost Guide</span>
            </Link>
          </div>
        </section>

        {/* Honest Budget & AI Disclaimers */}
        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-blue-600 font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>Recommended Seasons</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">March–May &amp; October–November</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-600 font-mono">
                <Plane className="w-3.5 h-3.5" />
                <span>Sample Flight Range</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">$850 – $1,450 USD (estimated)</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-600 font-mono">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Estimated Midrange Total</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">$1,850 – $2,400 / person</p>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            <strong>Notice:</strong> Costs are estimates, not live quotes. Check prices with the provider before you book. Sample itineraries are generated as planning ideas and can contain mistakes—check opening times, rail schedules, visas, and travel advice before you go.
          </p>
        </section>

        {/* Day-by-Day Sample Schedule */}
        <section aria-labelledby="schedule-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-blue-600" />
            <h2 id="schedule-heading" className="text-2xl font-display font-extrabold text-slate-900">
              Day-by-Day Sample Schedule
            </h2>
          </div>

          <div className="space-y-4">
            {SAMPLE_DAYS.map((item) => (
              <article
                key={item.day}
                className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-bold font-mono">
                      Day {item.day}
                    </span>
                    <h3 className="text-lg font-display font-bold text-slate-900">{item.title}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                    <MapPin className="w-3 h-3 text-blue-600" />
                    {item.city}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm text-slate-600 pt-1">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <strong className="text-slate-900 block mb-1 text-xs uppercase font-mono">Morning</strong>
                    {item.morning}
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <strong className="text-slate-900 block mb-1 text-xs uppercase font-mono">Afternoon</strong>
                    {item.afternoon}
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <strong className="text-slate-900 block mb-1 text-xs uppercase font-mono">Evening</strong>
                    {item.evening}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
                  <Utensils className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    <strong className="text-slate-800">Food ideas:</strong> {item.food}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-blue-600 text-white rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1">
            <h2 className="text-xl font-display font-extrabold">Want a custom Japan route for your exact dates?</h2>
            <p className="text-xs sm:text-sm text-blue-100">
              Adjust trip length, departure city, and Budget to Luxury stay preferences inside the Aventtur planner.
            </p>
          </div>
          <Link
            href="/?destination=Kyoto%2C%20Japan"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white text-blue-700 hover:bg-blue-50 text-xs sm:text-sm font-bold rounded-xl shrink-0 transition-colors"
          >
            <span>Open in AI Planner</span>
            <ExternalLink className="w-4 h-4" />
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

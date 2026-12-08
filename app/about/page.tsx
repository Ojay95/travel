import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';

export const metadata: Metadata = {
  title: 'About Aventtur',
  description:
    'Learn what Aventtur does, how AI trip planning works, and what to check before booking flights or hotels.',
  alternates: {
    canonical: 'https://www.aventtur.com/about',
  },
};

export default function AboutPage() {
  {/* [CONFIRM: Add legal entity name, operator/founder details, and company location] */}
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <AventurLogo size="sm" showTagline={true} />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <span>Open Planner</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 tracking-tight">
            About Aventtur
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Aventtur is an early-access AI trip-planning web app that turns your travel dates, budget, departure city, and preferences into a day-by-day itinerary with estimated costs.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-display font-bold text-slate-900">What Aventtur does</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 leading-relaxed">
            <li>Suggests destination matches or builds itineraries for a destination you choose.</li>
            <li>Generates day-by-day activity, dining, and local tip suggestions using AI.</li>
            <li>Shows estimated flight ranges and lodging budget tiers (Budget, Midrange, Luxury).</li>
            <li>Stores guest itineraries locally in your browser or syncs saved trips when you sign in.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-display font-bold text-slate-900">What Aventtur does not do</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 leading-relaxed">
            <li>Aventtur is not a travel agency, airline, or hotel booking provider.</li>
            <li>We do not sell tickets, take payments, or guarantee room or flight availability.</li>
            <li>Prices displayed inside Aventtur are estimates, not live quotes. Always check current prices and rules directly with the provider before booking.</li>
            <li>AI-generated schedules can contain mistakes. Check opening hours, local transport, visas, and official travel advisories before you travel.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-display font-bold text-slate-900">Who operates Aventtur</h2>
          {/* [CONFIRM: Add formal registered legal entity name, operator/founder details, and business location before launch] */}
          <p className="text-sm text-slate-600 leading-relaxed">
            Aventtur is an independent travel-planning service currently in early access. Formal registered business details are being finalized prior to full public launch. For inquiries, email{' '}
            <a href="mailto:info@aventtur.com" className="text-blue-600 hover:underline font-medium">
              info@aventtur.com
            </a>{' '}
            or visit the{' '}
            <Link href="/contact" className="text-blue-600 hover:underline font-medium">
              contact page
            </Link>.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

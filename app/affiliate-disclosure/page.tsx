import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Affiliate Disclosure',
  description:
    'Disclosure about external booking partner links and affiliate commissions on Aventtur.',
  alternates: {
    canonical: 'https://www.aventtur.com/affiliate-disclosure',
  },
};

export default function AffiliateDisclosurePage() {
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
            Affiliate Disclosure
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            How outbound travel and accommodation links work on Aventtur.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
          <p>
            Some outbound links inside Aventtur—such as links to Booking.com, Tripadvisor, Viator, and travel service partners like Airalo—are affiliate links routed through partner networks including Travelpayouts.
          </p>
          <p>
            If you click one of these links and complete a booking or qualifying action on the partner website, Aventtur may earn a commission at no additional cost to you.
          </p>
          <p>
            Affiliate relationships do not change the price you pay to a travel provider. Always compare options and review prices directly on the booking site before purchasing.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

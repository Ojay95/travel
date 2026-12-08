import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'Terms and conditions for using Aventtur AI travel planning tools and cost estimates.',
  alternates: {
    canonical: 'https://www.aventtur.com/terms',
  },
};

export default function TermsPage() {
  {/*
    [CONFIRM / LEGAL REVIEW REQUIRED BEFORE LAUNCH]:
    This Terms of Use page MUST be reviewed by a lawyer before public launch.
    Confirm:
    - Legal entity name (e.g., operator / company name)
    - Governing law and dispute jurisdiction
    - Age requirements and acceptable use policies
  */}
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
            Terms of Use
          </h1>
          <p className="text-sm text-slate-500">Last updated: November 26, 2026</p>
        </div>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-xl font-display font-bold text-slate-900">1. Informational Planning Tool Only</h2>
          <p>
            Aventtur provides AI-generated travel itineraries and approximate budget figures for informational purposes. Itineraries may contain inaccuracies, outdated venues, or incorrect opening hours. Always verify schedules, entry requirements, visas, and travel advisories independently before traveling.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">2. Estimates and Third-Party Providers</h2>
          <p>
            Flight and hotel costs shown in Aventtur are estimates, not live quotes or binding offers. When you follow external links to providers such as Booking.com or airlines, any reservations or payments are governed strictly by that provider&apos;s terms and policies.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">3. Acceptable Use</h2>
          <p>
            You agree not to abuse, scrape, overload, or attempt unauthorized access to Aventtur&apos;s APIs or user accounts.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">4. Availability and Liability</h2>
          <p>
            Aventtur is provided &ldquo;as is&rdquo; during early access without warranties of uninterrupted availability or accuracy. To the maximum extent permitted by law, the operators of Aventtur are not liable for travel disruptions, missed connections, or price changes on external sites.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Mail } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Contact Aventtur',
  description: 'How to reach the Aventtur team for support, privacy questions, or feedback.',
  alternates: {
    canonical: 'https://www.aventtur.com/contact',
  },
};

export default function ContactPage() {
  {/* [CONFIRM: Add physical mailing address if required before launch] */}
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
            Contact Aventtur
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Questions about your saved itineraries, privacy, or early-access feedback.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-blue-600">
            <Mail className="w-5 h-5" />
            <h2 className="text-xl font-display font-bold text-slate-900">Support &amp; General Inquiries</h2>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            You can reach the Aventtur team directly by email at{' '}
            <a
              href="mailto:info@aventtur.com"
              className="text-blue-600 hover:underline font-semibold"
            >
              info@aventtur.com
            </a>.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            For details on how trip data is handled in the meantime, please review our{' '}
            <Link href="/privacy" className="text-blue-600 hover:underline font-medium">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/terms" className="text-blue-600 hover:underline font-medium">
              Terms of Use
            </Link>.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

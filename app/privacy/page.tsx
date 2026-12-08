import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AventurLogo from '@/src/components/AventurLogo';
import SiteFooter from '@/src/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How Aventtur stores itineraries locally in your browser, handles Firebase accounts, and processes AI trip requests.',
  alternates: {
    canonical: 'https://www.aventtur.com/privacy',
  },
};

export default function PrivacyPage() {
  {/*
    [CONFIRM / LEGAL REVIEW REQUIRED BEFORE LAUNCH]:
    This draft reflects what the codebase currently collects and stores,
    but MUST be reviewed by a qualified lawyer before public launch.
    Confirm:
    - Legal entity name ([Legal Entity Name])
    - Registered business address and privacy contact email
    - Retention policy for Firestore traffic_logs and affiliate_clicks
    - Whether freeipapi.com IP lookup should remain active or be gated behind consent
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
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500">Last updated: November 26, 2026</p>
          <p className="text-base text-slate-600 leading-relaxed">
            This policy explains what information Aventtur stores in your browser and on our servers when you plan trips on this site.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-xl font-display font-bold text-slate-900">1. Trip Plans Saved in Your Browser</h2>
          <p>
            When you create or save itineraries as a guest, your trip plans, notes, and session preferences are stored locally in your browser using IndexedDB and local storage / session storage. Clearing your browser site data removes those locally saved trips.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">2. Account Sign-In and Cloud Sync</h2>
          <p>
            If you choose to create an account or sign in using Google Firebase Authentication, your name, email address, and saved itineraries are stored in Google Cloud Firestore so your plans can sync when you sign in.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">3. AI Trip Generation Requests</h2>
          <p>
            When you request destination matches, itineraries, or day remixes, your entered departure city, budget preference, trip length, and interests are sent to our server routes and processed using Google Gemini APIs to generate suggestions. Do not enter sensitive personal, payment, or passport information into prompt boxes.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">4. Consent-Gated Analytics &amp; Outbound Clicks</h2>
          <p>
            Optional Google Analytics (GA4) and visit telemetry (visited path, referrer, device type, a temporary session identifier, and approximate country/city via IP lookup) only run after you grant consent via the analytics banner. You can decline or change your preference at any time by clearing site storage in your browser. Separately, when you click an outbound partner link, Aventtur records the destination and referral tag to measure partner link usage.
          </p>

          <h2 className="text-xl font-display font-bold text-slate-900 pt-2">5. Contact &amp; Data Deletion</h2>
          <p>
            For privacy questions or account deletion requests, email{' '}
            <a href="mailto:info@aventtur.com" className="text-blue-600 hover:underline font-medium">
              info@aventtur.com
            </a>{' '}
            or visit our{' '}
            <Link href="/contact" className="text-blue-600 hover:underline font-medium">
              Contact page
            </Link>.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

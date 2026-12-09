import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AventurLogo from "@/src/components/AventurLogo";
import SiteFooter from "@/src/components/SiteFooter";
import VisaExplorerClient from "@/src/components/VisaExplorerClient";
import { getSiteUrl } from "@/src/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Passport & Visa Explorer: Entry Rules, City Exceptions & Trip Checklists",
  description:
    "Check where your passport takes you, inspect how UK/US/Schengen residence unlocks visa-free travel, and verify city-zone rules like Sharm El Sheikh vs. Cairo.",
  alternates: {
    canonical: "/visa",
  },
  openGraph: {
    type: "website",
    url: `${siteUrl}/visa`,
    siteName: "Aventtur",
    title: "Passport & Visa Explorer | Aventtur",
    description:
      "Check entry rules by passport, legal residence, and held visas—including resort-zone exceptions like Sharm El Sheikh vs. Cairo—before planning your trip.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Passport & Visa Explorer | Aventtur",
    description:
      "Interactive passport, residency, and city-zone visa intelligence built for global travelers.",
  },
};

export default async function VisaExplorerPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; passport?: string; residence?: string }>;
}) {
  const params = await searchParams;
  const initialDestination = params.destination || "";
  const initialPassport = params.passport || "Nigeria";
  const initialResidence = params.residence || "United Kingdom";

  const visaSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Visa Explorer",
            item: `${siteUrl}/visa`,
          },
        ],
      },
      {
        "@type": "WebApplication",
        name: "Aventtur Passport & Visa Explorer",
        url: `${siteUrl}/visa`,
        applicationCategory: "TravelApplication",
        description:
          "Passport, residency, and city-zone entry requirement explorer with step-by-step visa guidance.",
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(visaSchema) }}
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
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <Link href="/" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Trip Planner
            </Link>
            <Link href="/seasons" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Seasonal Hubs
            </Link>
            <Link href="/visa" className="text-slate-950 font-semibold whitespace-nowrap shrink-0">
              Visa Explorer
            </Link>
            <Link href="/destinations" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Destinations
            </Link>
            <Link href="/blog" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Blog
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              href="/?q=Plan%20a%20custom%20vacation"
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
            <span className="text-slate-900 font-semibold">Passport &amp; Visa Explorer</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-950 max-w-4xl">
            Where Does Your Passport Take You—And What Does Entry Really Require?
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            Compare visa-free destinations, residency and UK/US/Schengen visa unlocks, and city-specific exceptions like Sharm El Sheikh&apos;s Sinai resort stamp versus Cairo&apos;s embassy visa—then launch straight into your itinerary.
          </p>
        </section>

        <VisaExplorerClient
          initialDestination={initialDestination}
          initialPassport={initialPassport}
          initialResidence={initialResidence}
        />
      </main>

      <SiteFooter />
    </div>
  );
}

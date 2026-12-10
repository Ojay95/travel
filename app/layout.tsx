import React from 'react';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import PWARegistration from './PWARegistration';
import AnalyticsConsent from '@/src/components/AnalyticsConsent';
import { getSiteUrl } from '@/src/lib/seo';

const siteUrl = getSiteUrl();
const defaultTitle = 'Aventtur: AI Trip Planner and Itinerary Generator';
const defaultDescription =
  'Tell Aventtur your dates, budget and travel style and get a day-by-day itinerary with flight and hotel cost estimates in minutes.';

export const viewport: Viewport = {
  themeColor: '#2563eb',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: '%s | Aventtur',
  },
  description: defaultDescription,
  applicationName: 'Aventtur',
  category: 'Travel',
  keywords: [
    'AI trip planner',
    'AI itinerary generator',
    'vacation planner',
    'travel budget estimator',
    'Aventtur',
  ],
  alternates: {
    canonical: 'https://www.aventtur.com/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://www.aventtur.com/',
    siteName: 'Aventtur',
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Aventtur: AI Trip Planner and Itinerary Generator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: defaultTitle,
    description: defaultDescription,
    images: ['/twitter-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
  // [CONFIRM: Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION once verified in Google Search Console]
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Note: Structured data is kept factual (no unconfirmed offers, ratings, or social profiles)
  // No social profile URLs exist yet; add verified URLs to Organization.sameAs once published.
  const globalSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Aventtur',
        url: siteUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${siteUrl}/favicon.png`,
        },
        description: defaultDescription,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'Aventtur',
        publisher: { '@id': `${siteUrl}/#organization` },
      },
      {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#webapp`,
        name: 'Aventtur',
        url: siteUrl,
        applicationCategory: 'TravelApplication',
        description: defaultDescription,
      },
    ],
  };

  return (
    <html lang="en">
      <head>
        <link rel="alternate" type="text/plain" title="LLM Context" href="/llms.txt" />
        <script
          {...({ nowprocket: '' } as React.ScriptHTMLAttributes<HTMLScriptElement>)}
          data-noptimize="1"
          data-cfasync="false"
          data-wpfc-render="false"
          seraph-accel-crit="1"
          data-no-defer="1"
          data-cmp-ab="2"
          dangerouslySetInnerHTML={{
            __html: `(function(){var script=document.createElement("script");script.async=1;script.setAttribute("data-cmp-ab","2");script.src='https://emrldco.com/NjEzNzg3.js?t=613787';document.head.appendChild(script);})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(globalSchema) }}
        />
      </head>
      <body className="overflow-x-clip">
        <PWARegistration />
        {children}
        <AnalyticsConsent />
      </body>
    </html>
  );
}

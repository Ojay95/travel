import React from 'react';
import type { Metadata } from 'next';
import fs from 'fs';
import path from 'path';
import App from '../src/App';
import { getDestinationsCatalog, getSiteUrl, LANDING_FAQS } from '@/src/lib/seo';

const siteUrl = getSiteUrl();

function getSharedPlanForMetadata(shareId: string): {
  title?: string;
  destinationName?: string;
  daysCount?: number;
} | null {
  try {
    const plansFile = path.join(process.cwd(), 'data', 'plans_db.json');
    if (!fs.existsSync(plansFile)) return null;
    const parsed = JSON.parse(fs.readFileSync(plansFile, 'utf-8'));
    const plan = (parsed.plans || []).find((p: any) => p.id === shareId);
    if (!plan) return null;
    return {
      title: plan.title,
      destinationName: plan.destination?.name
        ? `${plan.destination.name}${plan.destination.country ? `, ${plan.destination.country}` : ''}`
        : undefined,
      daysCount: Array.isArray(plan.itinerary) ? plan.itinerary.length : undefined,
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ share?: string; destination?: string; season?: string; q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;

  if (params.share) {
    const shared = getSharedPlanForMetadata(params.share);
    const sharedTitle = shared?.title
      ? `${shared.title} — Shared Trip Itinerary`
      : 'Shared AI Travel Itinerary';
    const sharedDesc = shared?.destinationName
      ? `Explore this ${shared.daysCount ? `${shared.daysCount}-day ` : ''}shared itinerary for ${shared.destinationName} and clone it into your Aventtur travel journal.`
      : 'View and clone this personalized travel itinerary, hotel estimate, and daily route in Aventtur.';

    return {
      title: sharedTitle,
      description: sharedDesc.slice(0, 160),
      robots: {
        index: false,
        follow: false,
      },
      openGraph: {
        type: 'article',
        title: `${sharedTitle} | Aventtur`,
        description: sharedDesc.slice(0, 160),
      },
      twitter: {
        card: 'summary_large_image',
        title: `${sharedTitle} | Aventtur`,
        description: sharedDesc.slice(0, 160),
      },
    };
  }

  if (params.destination || params.season || params.q) {
    return {
      alternates: {
        canonical: 'https://www.aventtur.com/',
      },
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  return {
    alternates: {
      canonical: 'https://www.aventtur.com/',
    },
  };
}

export default function Home() {
  const destinations = getDestinationsCatalog();

  const homeStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}/#faq`,
        mainEntity: LANDING_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
      {
        '@type': 'HowTo',
        '@id': `${siteUrl}/#howto`,
        name: 'How to Plan a Trip in Minutes with Aventtur',
        description:
          'Generate an AI travel itinerary with estimated costs and save it to your browser journal in three steps.',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Tell Us About Your Trip',
            text: 'Provide travel dates, departure city, companions, and preferences. Enter a specific destination or let the AI discover options for you.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'AI Builds Your Itinerary',
            text: 'Itineraries are generated with AI to suggest a customized daily schedule, estimated costs, and lodging options.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Review, Save & Book',
            text: 'Open external links to check current hotel and flight pricing, and keep your saved itinerary in your browser journal.',
          },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${siteUrl}/#destinations`,
        name: 'Handpicked Worldwide Destinations on Aventtur',
        numberOfItems: destinations.length,
        itemListElement: destinations.map((dest, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${dest.name}, ${dest.country}`,
          url: `${siteUrl}/destinations/${dest.id}`,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }}
      />
      <App />
    </>
  );
}

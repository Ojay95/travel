import { NextResponse } from 'next/server';
import { getDestinationsCatalog, getSiteUrl, LANDING_FAQS } from '@/src/lib/seo';

export async function GET() {
  const siteUrl = getSiteUrl();
  const destinations = getDestinationsCatalog();

  const destinationLinks = destinations
    .map(
      (d) =>
        `- [${d.name}, ${d.country} Travel Guide](${siteUrl}/destinations/${d.id}): ${d.tagline} Best season: ${d.bestSeason}. Flights typically $${d.estimatedFlightCost.minPrice}–$${d.estimatedFlightCost.maxPrice}.`
    )
    .join('\n');

  const faqBlock = LANDING_FAQS.map(
    (f) => `### ${f.question}\n${f.answer}`
  ).join('\n\n');

  const content = `# Aventtur — AI Travel Planner & Offline Trip Journal

> Aventtur is an early-access AI trip planner that turns departure city, duration, companions, budget tier, and travel interests into day-by-day itineraries with estimated flight and hotel costs in minutes.

## Core Capabilities
- **AI Destination Matching**: Suggests destination matches or builds plans for a specific city.
- **Day-by-Day Interactive Itineraries**: Generates morning, afternoon, evening, and dining blocks with one-click day remixing and activity checklists.
- **Cost Estimates**: Shows illustrative round-trip flight ranges and Budget, Midrange, and Luxury accommodation estimates (not live quotes).
- **Browser & Account Storage**: Stores guest plans locally in browser IndexedDB storage with optional signed-in Firestore sync and JSON backup export.
- **Shareable Itineraries**: Generates direct public trip links so collaborators can view and clone itineraries.

## Primary Pages
- [Home & AI Trip Planner](${siteUrl}/): Interactive AI vacation concierge and planner workspace.
- [Destination Travel Guides Hub](${siteUrl}/destinations): Browse curated seasonal timing, flight estimates, and accommodation tiers worldwide.
- [7 Days in Japan Sample Itinerary](${siteUrl}/itineraries/7-days-in-japan): Sample week across Tokyo, Kyoto, and Osaka with estimated costs.
- [Complete LLM Reference](${siteUrl}/llms-full.txt): Extended structured dataset of destinations, nightly hotel tiers, and flight tips.
- [XML Sitemap](${siteUrl}/sitemap.xml)

## Curated Destination Guides
${destinationLinks}

## Direct Answers (AEO Summary)
${faqBlock}
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

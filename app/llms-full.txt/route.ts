import { NextResponse } from 'next/server';
import {
  getDestinationFaqs,
  getDestinationsCatalog,
  getSiteUrl,
  LANDING_FAQS,
} from '@/src/lib/seo';

export async function GET() {
  const siteUrl = getSiteUrl();
  const destinations = getDestinationsCatalog();

  const destinationSections = destinations
    .map((d) => {
      const hotels = d.recommendedHotels
        .map(
          (h) =>
            `  - **${h.tier.toUpperCase()} — ${h.name}** ($${h.costPerNight}/night): ${h.description} Highlights: ${h.highlights.join(', ')}.`
        )
        .join('\n');

      const faqs = getDestinationFaqs(d)
        .map((q) => `  - **Q: ${q.question}**\n    A: ${q.answer}`)
        .join('\n');

      return `## ${d.name}, ${d.country} (${d.region})
- **URL**: ${siteUrl}/destinations/${d.id}
- **Tagline**: ${d.tagline}
- **Overview**: ${d.description}
- **Best For**: ${d.whyItFits}
- **Best Season to Visit**: ${d.bestSeason}
- **Local Atmosphere**: ${d.localVibe}
- **Estimated Round-Trip Flights**: $${d.estimatedFlightCost.minPrice} – $${d.estimatedFlightCost.maxPrice} USD
- **Flight & Transit Tip**: ${d.estimatedFlightCost.advice}
- **Recommended Accommodations**:
${hotels}
- **Destination FAQs**:
${faqs}`;
    })
    .join('\n\n---\n\n');

  const globalFaqs = LANDING_FAQS.map(
    (f) => `- **Q: ${f.question}**\n  A: ${f.answer}`
  ).join('\n');

  const content = `# Aventtur — Complete Knowledge Base for AI & Search Engines

Canonical Base URL: ${siteUrl}
Application Type: WebApplication / Travel Concierge (Free, Offline-Ready PWA)
Last Updated: ${new Date().toISOString().split('T')[0]}

## Product Summary
Aventtur is an early-access AI trip planner. Travelers enter their departure city, trip length (1–14 days), group type (Solo, Couple, Family, Friends), budget tier (Budget, Midrange, Luxury), and travel interests to receive destination suggestions, estimated flight and lodging cost ranges (not live quotes), and editable daily itineraries.

## Frequently Asked Questions
${globalFaqs}

---

# Global Destination Dataset (${destinations.length} Curated Guides)

${destinationSections}
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

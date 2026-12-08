import catalogData from '@/data/destination_catalog.json';

export interface CatalogHotel {
  name: string;
  tier: 'budget' | 'mid' | 'luxury' | string;
  costPerNight: number;
  description: string;
  highlights: string[];
}

export interface CatalogDestination {
  id: string;
  name: string;
  country: string;
  region: string;
  tagline: string;
  description: string;
  whyItFits: string;
  bestSeason: string;
  localVibe: string;
  estimatedFlightCost: {
    minPrice: number;
    maxPrice: number;
    advice: string;
  };
  recommendedHotels: CatalogHotel[];
}

export interface FAQItem {
  question: string;
  answer: string;
}

const DEFAULT_PUBLIC_URL = 'https://www.aventtur.com';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    DEFAULT_PUBLIC_URL;
  return raw.replace(/\/+$/, '');
}

export function getDestinationsCatalog(): CatalogDestination[] {
  return catalogData as CatalogDestination[];
}

export function getDestinationBySlug(slug: string): CatalogDestination | undefined {
  return getDestinationsCatalog().find((d) => d.id === slug);
}

export const LANDING_FAQS: FAQItem[] = [
  {
    question: 'How does the AI create my travel itinerary?',
    answer:
      'Aventtur takes your departure city, travel dates, budget tier, companions, and travel interests and uses AI to generate a day-by-day itinerary with estimated flight and hotel costs.',
  },
  {
    question: 'Can I customize or change my trip after it is generated?',
    answer:
      'Yes. You can edit trip titles, check off activities, add or remove stops, and ask AI to remix any single day to change activities or pace.',
  },
  {
    question: 'Are the flight and hotel prices live?',
    answer:
      'No. Costs shown inside Aventtur are planning estimates, not live quotes. Always check current prices and availability directly with Booking.com, airlines, or the provider before booking.',
  },
  {
    question: 'Can I view my saved itineraries offline while traveling?',
    answer:
      'Yes. Guest itineraries are saved locally in your browser on your device so you can view them offline, and they do not sync between devices. If you sign in with an account, saved itineraries also sync to Cloud Firestore across devices while keeping an offline browser copy.',
  },
];

export function getDestinationFaqs(dest: CatalogDestination): FAQItem[] {
  const budgetHotel = dest.recommendedHotels.find((h) => h.tier === 'budget');
  const midHotel = dest.recommendedHotels.find((h) => h.tier === 'mid');
  const luxuryHotel = dest.recommendedHotels.find((h) => h.tier === 'luxury');

  const hotelSummary = [
    budgetHotel ? `Budget (${budgetHotel.name}, ~$${budgetHotel.costPerNight}/night)` : null,
    midHotel ? `Midrange (${midHotel.name}, ~$${midHotel.costPerNight}/night)` : null,
    luxuryHotel ? `Luxury (${luxuryHotel.name}, ~$${luxuryHotel.costPerNight}/night)` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return [
    {
      question: `What is the best time of year to visit ${dest.name}, ${dest.country}?`,
      answer: `The recommended travel window for ${dest.name} is ${dest.bestSeason}. Visiting during shoulder periods in this window typically balances pleasant weather with better hotel and flight availability.`,
    },
    {
      question: `How much do flights and hotels cost in ${dest.name}?`,
      answer: `As an illustration for planning only, estimated round-trip flights to ${dest.name} range from $${dest.estimatedFlightCost.minPrice} to $${dest.estimatedFlightCost.maxPrice} depending on your departure hub. Sample nightly estimates span ${hotelSummary}. Always check live rates with providers before booking.`,
    },
    {
      question: `How can I save money getting to ${dest.name}?`,
      answer: dest.estimatedFlightCost.advice,
    },
    {
      question: `Who is ${dest.name} best suited for?`,
      answer: `${dest.whyItFits} Expect a local atmosphere characterized by: ${dest.localVibe}`,
    },
  ];
}

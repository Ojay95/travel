export interface RecommendedHotel {
  name: string;
  tier: 'budget' | 'mid' | 'luxury';
  costPerNight: number;
  description: string;
  highlights: string[];
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  originIata?: string;
  destinationIata?: string;
  matchScore: number;
  tagline: string;
  description: string;
  whyItFits: string;
  bestSeason: string;
  localVibe: string;
  entryNote?: string;
  estimatedFlightCost: {
    minPrice: number;
    maxPrice: number;
    advice: string;
  };
  liveFlightBaseline?: {
    price: number;
    airline?: string;
    currency: string;
    source: string;
    departureAt?: string;
  };
  recommendedHotels: RecommendedHotel[];
}

export interface Activity {
  time: 'Morning' | 'Afternoon' | 'Evening';
  title: string;
  description: string;
  estimatedCost: number;
  locationName: string;
  neighborhood?: string;
  bookingCategory?: 'free_walk' | 'ticketed_tour';
  completed?: boolean;
}

export interface RecommendedFood {
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  dishName: string;
  specialtyDetails: string;
  avgCost: number;
  venueRecommendation: string;
  completed?: boolean;
}

export interface ItineraryDay {
  dayNumber: number;
  theme: string;
  activities: Activity[];
  recommendedFood: RecommendedFood[];
  localTip: string;
  notes?: string;
}

export interface UserInputs {
  origin: string;
  duration: number;
  startDate?: string;
  endDate?: string;
  companions: 'Solo' | 'Couple' | 'Family' | 'Friends';
  adults?: number;
  children?: number;
  interests: string[];
  budgetCategory: 'Budget' | 'Midrange' | 'Luxury';
  targetBudget?: number;
  additionalDetails: string;
  specificDestination?: string;
  passportCountry?: string;
  residenceCountry?: string;
  heldVisas?: string[];
  visaPreference?: 'any' | 'visa_friendly';
  recipientEmail?: string;
  sendToEmail?: boolean;
}

export interface VacationPlan {
  id: string;
  title: string;
  destination: Destination;
  selectedHotel: RecommendedHotel;
  daysCount: number;
  itinerary: ItineraryDay[];
  userInputs: UserInputs;
  createdAt: string;
}

export type BlogCategory =
  | 'Destination Guides'
  | 'Budget Tips'
  | 'Itineraries'
  | 'Travel Logistics';

export type BlogStatus = 'draft' | 'published';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  category: BlogCategory;
  tags: string[];
  featuredDestination: string;
  coverImageUrl: string;
  coverImageAlt: string;
  seoTitle: string;
  seoDescription: string;
  authorName: string;
  readingTimeMinutes: number;
  status: BlogStatus;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPostInput {
  slug: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  category: BlogCategory;
  tags: string[];
  featuredDestination: string;
  coverImageUrl: string;
  coverImageAlt: string;
  seoTitle: string;
  seoDescription: string;
  authorName: string;
  status: BlogStatus;
  publishedAt?: string;
}

export type SeasonRegion = 'Africa' | 'Asia' | 'Europe' | 'Americas';

export interface SeasonalBookingPhase {
  phase: string;
  timing: string;
  advice: string;
}

export interface SeasonalNeighborhood {
  name: string;
  city: string;
  vibe: string;
  bestFor: string;
  nightlyTierEstimate: string;
}

export interface SeasonalLogisticsTip {
  topic: string;
  detail: string;
}

export interface SeasonalBudgetTier {
  tier: string;
  nightlyStay: string;
  dailyFoodTransit: string;
  eventExtras: string;
}

export interface SeasonalFaq {
  question: string;
  answer: string;
}

export interface SeasonalHub {
  id: string;
  slug: string;
  title: string;
  seasonTag: string;
  region: SeasonRegion;
  countries: string;
  featuredDestination: string;
  peakMonths: number[];
  peakWindowLabel: string;
  bestBookingWindow: string;
  tagline: string;
  overview: string;
  coverImageUrl: string;
  coverImageAlt: string;
  plannerSeedNotes: string;
  plannerSuggestedDays: number;
  bookingTimeline: SeasonalBookingPhase[];
  neighborhoods: SeasonalNeighborhood[];
  logisticsPlaybook: SeasonalLogisticsTip[];
  budgetTiers: SeasonalBudgetTier[];
  highlights: string[];
  faqs: SeasonalFaq[];
  status: BlogStatus;
  createdAt: string;
  updatedAt: string;
}

export type VisaStatusCategory =
  | 'visa_free'
  | 'zone_exception'
  | 'e_visa'
  | 'visa_on_arrival'
  | 'embassy_visa';

export interface VisaCityException {
  zone: string;
  ruleSummary: string;
  comparisonNote: string;
}

export interface VisaProcessStep {
  step: number;
  title: string;
  detail: string;
}

export interface VisaSourceLink {
  title: string;
  uri: string;
}

export interface CuratedVisaRule {
  id: string;
  destination: string;
  country: string;
  region: 'Africa' | 'Asia' | 'Europe' | 'Americas' | 'Middle East' | 'Oceania';
  passportMatches: string[];
  requiresResidenceOrVisaAnyOf?: string[];
  status: VisaStatusCategory;
  statusLabel: string;
  maxStay: string;
  leadTime: string;
  estimatedFee: string;
  headline: string;
  summary: string;
  cityException?: VisaCityException;
  residencyUnlockNote?: string;
  transitWarning?: string;
  documentsChecklist: string[];
  officialPortalUrl?: string;
  officialPortalLabel?: string;
}

export interface VisaLookupResult {
  passportCountry: string;
  residenceCountry: string;
  heldVisas: string[];
  origin: string;
  destination: string;
  status: VisaStatusCategory;
  statusLabel: string;
  headline: string;
  summary: string;
  maxStay: string;
  leadTime: string;
  estimatedFee: string;
  cityExceptions: VisaCityException[];
  residencyUnlockNote: string;
  transitWarning: string;
  steps: VisaProcessStep[];
  documentsChecklist: string[];
  officialLinks: VisaSourceLink[];
  groundingSources: VisaSourceLink[];
  groundedWithSearch: boolean;
  lastChecked: string;
  disclaimer: string;
}



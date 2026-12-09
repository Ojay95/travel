import { db, auth } from './firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  BlogStatus,
  SeasonalBookingPhase,
  SeasonalBudgetTier,
  SeasonalFaq,
  SeasonalHub,
  SeasonalLogisticsTip,
  SeasonalNeighborhood,
  SeasonRegion,
} from '../types';
import { STARTER_SEASONAL_HUBS, sortSeasonalHubsByUpcoming } from './seasonalSeed';
import { slugifyTitle, validateCoverImageUrl } from './blogService';
import { OperationType } from './firestoreService';

export interface SeasonalHubInput {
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
}

function handleSeasonalFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path,
  };
  console.error('Seasonal Hubs Firestore Error:', JSON.stringify(errInfo));
  throw new Error(error instanceof Error ? error.message : 'Seasonal hub database operation failed.');
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : fallback;
  return str.slice(0, maxLen);
}

function normalizeTimestamp(ts: any): string {
  if (!ts) return new Date(0).toISOString();
  if (typeof ts === 'string') return ts;
  if (typeof ts?.toDate === 'function') return ts.toDate().toISOString();
  if (typeof ts?.seconds === 'number') return new Date(ts.seconds * 1000).toISOString();
  return new Date(0).toISOString();
}

function normalizeRegion(raw: unknown): SeasonRegion {
  if (raw === 'Africa' || raw === 'Asia' || raw === 'Europe' || raw === 'Americas') {
    return raw;
  }
  return 'Africa';
}

function normalizeStatus(status: unknown): BlogStatus {
  return status === 'published' ? 'published' : 'draft';
}

function sanitizePeakMonths(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [12];
  const unique = Array.from(
    new Set(
      raw
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 12)
    )
  ).slice(0, 12);
  return unique.length > 0 ? unique : [12];
}

function sanitizeMapList<T>(
  raw: unknown,
  maxItems: number,
  mapper: (item: any) => T | null
): T[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(mapper)
    .filter((item): item is T => item !== null)
    .slice(0, maxItems);
}

function mapDocToSeasonalHub(id: string, data: any): SeasonalHub {
  return {
    id,
    slug: clampString(data.slug || id, 128),
    title: clampString(data.title, 160),
    seasonTag: clampString(data.seasonTag, 80),
    region: normalizeRegion(data.region),
    countries: clampString(data.countries, 120),
    featuredDestination: clampString(data.featuredDestination, 128),
    peakMonths: sanitizePeakMonths(data.peakMonths),
    peakWindowLabel: clampString(data.peakWindowLabel, 100),
    bestBookingWindow: clampString(data.bestBookingWindow, 160),
    tagline: clampString(data.tagline, 280),
    overview: clampString(data.overview, 4000),
    coverImageUrl: clampString(data.coverImageUrl, 1024),
    coverImageAlt: clampString(data.coverImageAlt, 200),
    plannerSeedNotes: clampString(data.plannerSeedNotes, 500),
    plannerSuggestedDays:
      typeof data.plannerSuggestedDays === 'number' && Number.isFinite(data.plannerSuggestedDays)
        ? Math.min(14, Math.max(1, Math.round(data.plannerSuggestedDays)))
        : 6,
    bookingTimeline: sanitizeMapList<SeasonalBookingPhase>(data.bookingTimeline, 6, (item) => {
      const phase = clampString(item?.phase, 80);
      const timing = clampString(item?.timing, 100);
      const advice = clampString(item?.advice, 320);
      if (!timing && !advice) return null;
      return { phase, timing, advice };
    }),
    neighborhoods: sanitizeMapList<SeasonalNeighborhood>(data.neighborhoods, 10, (item) => {
      const name = clampString(item?.name, 100);
      const city = clampString(item?.city, 80);
      const vibe = clampString(item?.vibe, 240);
      const bestFor = clampString(item?.bestFor, 240);
      const nightlyTierEstimate = clampString(item?.nightlyTierEstimate, 80);
      if (!name) return null;
      return { name, city, vibe, bestFor, nightlyTierEstimate };
    }),
    logisticsPlaybook: sanitizeMapList<SeasonalLogisticsTip>(data.logisticsPlaybook, 10, (item) => {
      const topic = clampString(item?.topic, 120);
      const detail = clampString(item?.detail, 450);
      if (!topic && !detail) return null;
      return { topic, detail };
    }),
    budgetTiers: sanitizeMapList<SeasonalBudgetTier>(data.budgetTiers, 5, (item) => {
      const tier = clampString(item?.tier, 80);
      const nightlyStay = clampString(item?.nightlyStay, 100);
      const dailyFoodTransit = clampString(item?.dailyFoodTransit, 100);
      const eventExtras = clampString(item?.eventExtras, 140);
      if (!tier) return null;
      return { tier, nightlyStay, dailyFoodTransit, eventExtras };
    }),
    highlights: Array.isArray(data.highlights)
      ? data.highlights
          .filter((h: unknown): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h: string) => h.trim().slice(0, 180))
          .slice(0, 12)
      : [],
    faqs: sanitizeMapList<SeasonalFaq>(data.faqs, 10, (item) => {
      const question = clampString(item?.question, 220);
      const answer = clampString(item?.answer, 600);
      if (!question || !answer) return null;
      return { question, answer };
    }),
    status: normalizeStatus(data.status),
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

/**
 * Fetch all seasonal hubs (drafts and published) for the authenticated Admin CMS.
 */
export async function getAdminSeasonalHubs(limitCount = 100): Promise<SeasonalHub[]> {
  const path = 'seasonal_hubs';
  try {
    const hubsRef = collection(db, path);
    const snap = await getDocs(query(hubsRef, limit(limitCount)));
    const hubs: SeasonalHub[] = [];
    snap.forEach((docSnap) => {
      hubs.push(mapDocToSeasonalHub(docSnap.id, docSnap.data()));
    });
    return sortSeasonalHubsByUpcoming(hubs);
  } catch (error) {
    handleSeasonalFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Save or update a seasonal hub in Firestore following firebase-blueprint.json bounds.
 */
export async function saveSeasonalHub(input: SeasonalHubInput, isNew: boolean): Promise<SeasonalHub> {
  const cleanSlug = slugifyTitle(input.slug || input.seasonTag || input.title);
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    throw new Error('URL slug must contain lowercase letters, numbers, or hyphens.');
  }

  const cleanTitle = clampString(input.title, 160);
  if (!cleanTitle) throw new Error('Hub title is required.');

  const cleanSeasonTag = clampString(input.seasonTag, 80);
  if (!cleanSeasonTag) throw new Error('Season tag (e.g., Detty December) is required.');

  const cleanCountries = clampString(input.countries, 120);
  if (!cleanCountries) throw new Error('Countries field is required.');

  const cleanDestination = clampString(input.featuredDestination, 128);
  if (!cleanDestination) throw new Error('Featured planner destination is required.');

  const cleanPeakWindowLabel = clampString(input.peakWindowLabel, 100);
  if (!cleanPeakWindowLabel) throw new Error('Peak window label is required.');

  const cleanBestBooking = clampString(input.bestBookingWindow, 160);
  if (!cleanBestBooking) throw new Error('Best booking window is required.');

  const cleanTagline = clampString(input.tagline, 280);
  if (!cleanTagline) throw new Error('Tagline summary is required.');

  const cleanOverview = clampString(input.overview, 4000);
  if (!cleanOverview) throw new Error('Overview guide text is required.');

  const cleanCoverUrl = validateCoverImageUrl(input.coverImageUrl || '');
  const cleanPeakMonths = sanitizePeakMonths(input.peakMonths);
  const cleanDays = Math.min(14, Math.max(1, Math.round(Number(input.plannerSuggestedDays) || 6)));
  const cleanStatus = normalizeStatus(input.status);

  const cleanTimeline = sanitizeMapList<SeasonalBookingPhase>(input.bookingTimeline, 6, (item) => {
    const phase = clampString(item?.phase, 80);
    const timing = clampString(item?.timing, 100);
    const advice = clampString(item?.advice, 320);
    if (!timing && !advice) return null;
    return { phase, timing, advice };
  });

  const cleanNeighborhoods = sanitizeMapList<SeasonalNeighborhood>(input.neighborhoods, 10, (item) => {
    const name = clampString(item?.name, 100);
    const city = clampString(item?.city, 80);
    const vibe = clampString(item?.vibe, 240);
    const bestFor = clampString(item?.bestFor, 240);
    const nightlyTierEstimate = clampString(item?.nightlyTierEstimate, 80);
    if (!name) return null;
    return { name, city, vibe, bestFor, nightlyTierEstimate };
  });

  const cleanLogistics = sanitizeMapList<SeasonalLogisticsTip>(input.logisticsPlaybook, 10, (item) => {
    const topic = clampString(item?.topic, 120);
    const detail = clampString(item?.detail, 450);
    if (!topic && !detail) return null;
    return { topic, detail };
  });

  const cleanBudgets = sanitizeMapList<SeasonalBudgetTier>(input.budgetTiers, 5, (item) => {
    const tier = clampString(item?.tier, 80);
    const nightlyStay = clampString(item?.nightlyStay, 100);
    const dailyFoodTransit = clampString(item?.dailyFoodTransit, 100);
    const eventExtras = clampString(item?.eventExtras, 140);
    if (!tier) return null;
    return { tier, nightlyStay, dailyFoodTransit, eventExtras };
  });

  const cleanHighlights = (input.highlights || [])
    .map((h) => clampString(h, 180))
    .filter(Boolean)
    .slice(0, 12);

  const cleanFaqs = sanitizeMapList<SeasonalFaq>(input.faqs, 10, (item) => {
    const question = clampString(item?.question, 220);
    const answer = clampString(item?.answer, 600);
    if (!question || !answer) return null;
    return { question, answer };
  });

  const path = `seasonal_hubs/${cleanSlug}`;

  const payload = {
    title: cleanTitle,
    seasonTag: cleanSeasonTag,
    region: normalizeRegion(input.region),
    countries: cleanCountries,
    featuredDestination: cleanDestination,
    peakMonths: cleanPeakMonths,
    peakWindowLabel: cleanPeakWindowLabel,
    bestBookingWindow: cleanBestBooking,
    tagline: cleanTagline,
    overview: cleanOverview,
    coverImageUrl: cleanCoverUrl,
    coverImageAlt: clampString(input.coverImageAlt, 200),
    plannerSeedNotes: clampString(input.plannerSeedNotes, 500),
    plannerSuggestedDays: cleanDays,
    bookingTimeline: cleanTimeline,
    neighborhoods: cleanNeighborhoods,
    logisticsPlaybook: cleanLogistics,
    budgetTiers: cleanBudgets,
    highlights: cleanHighlights,
    faqs: cleanFaqs,
    status: cleanStatus,
  };

  try {
    const docRef = doc(db, 'seasonal_hubs', cleanSlug);

    if (isNew) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        throw new Error(`A seasonal hub with slug "${cleanSlug}" already exists.`);
      }

      await setDoc(docRef, {
        id: cleanSlug,
        slug: cleanSlug,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }

    const nowIso = new Date().toISOString();
    return {
      id: cleanSlug,
      slug: cleanSlug,
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleSeasonalFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
    throw error;
  }
}

export async function deleteSeasonalHub(slug: string): Promise<void> {
  const path = `seasonal_hubs/${slug}`;
  try {
    await deleteDoc(doc(db, 'seasonal_hubs', slug));
  } catch (error) {
    handleSeasonalFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Import the 9 curated global seasonal hubs into Firestore on admin command.
 */
export async function seedStarterSeasonalHubs(): Promise<number> {
  let createdCount = 0;
  for (const starter of STARTER_SEASONAL_HUBS) {
    const docRef = doc(db, 'seasonal_hubs', starter.slug);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await saveSeasonalHub(
        {
          slug: starter.slug,
          title: starter.title,
          seasonTag: starter.seasonTag,
          region: starter.region,
          countries: starter.countries,
          featuredDestination: starter.featuredDestination,
          peakMonths: starter.peakMonths,
          peakWindowLabel: starter.peakWindowLabel,
          bestBookingWindow: starter.bestBookingWindow,
          tagline: starter.tagline,
          overview: starter.overview,
          coverImageUrl: starter.coverImageUrl,
          coverImageAlt: starter.coverImageAlt,
          plannerSeedNotes: starter.plannerSeedNotes,
          plannerSuggestedDays: starter.plannerSuggestedDays,
          bookingTimeline: starter.bookingTimeline,
          neighborhoods: starter.neighborhoods,
          logisticsPlaybook: starter.logisticsPlaybook,
          budgetTiers: starter.budgetTiers,
          highlights: starter.highlights,
          faqs: starter.faqs,
          status: 'published',
        },
        true
      );
      createdCount += 1;
    }
  }
  return createdCount;
}

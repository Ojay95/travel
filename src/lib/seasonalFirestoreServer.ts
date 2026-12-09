import firebaseConfig from '@/firebase-applet-config.json';
import {
  SeasonalBookingPhase,
  SeasonalBudgetTier,
  SeasonalFaq,
  SeasonalHub,
  SeasonalLogisticsTip,
  SeasonalNeighborhood,
  SeasonRegion,
} from '../types';
import { sortSeasonalHubsByUpcoming, STARTER_SEASONAL_HUBS } from './seasonalSeed';

const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
const API_KEY = firebaseConfig.apiKey;

function normalizeRegion(raw: unknown): SeasonRegion {
  if (raw === 'Africa' || raw === 'Asia' || raw === 'Europe' || raw === 'Americas') {
    return raw;
  }
  return 'Africa';
}

function readStringField(fields: Record<string, any> | undefined, key: string, fallback = ''): string {
  const v = fields?.[key];
  if (!v) return fallback;
  if (typeof v.stringValue === 'string') return v.stringValue;
  if (typeof v.timestampValue === 'string') return v.timestampValue;
  return fallback;
}

function readIntField(fields: Record<string, any> | undefined, key: string, fallback = 6): number {
  const v = fields?.[key];
  if (!v) return fallback;
  const raw = v.integerValue ?? v.doubleValue;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.round(parsed) : fallback;
}

function readStringArrayField(fields: Record<string, any> | undefined, key: string): string[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((item: any) => (typeof item?.stringValue === 'string' ? item.stringValue.trim() : ''))
    .filter(Boolean);
}

function readIntArrayField(fields: Record<string, any> | undefined, key: string): number[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((item: any) => Number(item?.integerValue ?? item?.doubleValue))
    .filter((num: number) => Number.isFinite(num) && num >= 1 && num <= 12)
    .map((num: number) => Math.round(num));
}

function readMapArrayField<T>(
  fields: Record<string, any> | undefined,
  key: string,
  keys: (keyof T)[]
): T[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  const results: T[] = [];

  for (const item of values) {
    const mapFields = item?.mapValue?.fields;
    if (!mapFields || typeof mapFields !== 'object') continue;
    const obj: Record<string, string> = {};
    for (const k of keys) {
      obj[String(k)] = readStringField(mapFields, String(k));
    }
    const hasContent = Object.values(obj).some((val) => val.trim().length > 0);
    if (hasContent) {
      results.push(obj as T);
    }
  }
  return results;
}

function decodeFirestoreSeasonalHub(docObj: any): SeasonalHub | null {
  if (!docObj || !docObj.name || !docObj.fields) return null;
  const fields = docObj.fields as Record<string, any>;
  const nameParts = String(docObj.name).split('/');
  const docId = nameParts[nameParts.length - 1] || '';
  const slug = readStringField(fields, 'slug', docId);
  const title = readStringField(fields, 'title');
  const status = readStringField(fields, 'status');

  if (!slug || !title || status !== 'published') {
    return null;
  }

  const peakMonths = readIntArrayField(fields, 'peakMonths');

  return {
    id: docId || slug,
    slug,
    title,
    seasonTag: readStringField(fields, 'seasonTag', title),
    region: normalizeRegion(readStringField(fields, 'region')),
    countries: readStringField(fields, 'countries'),
    featuredDestination: readStringField(fields, 'featuredDestination'),
    peakMonths: peakMonths.length > 0 ? peakMonths : [12],
    peakWindowLabel: readStringField(fields, 'peakWindowLabel'),
    bestBookingWindow: readStringField(fields, 'bestBookingWindow'),
    tagline: readStringField(fields, 'tagline'),
    overview: readStringField(fields, 'overview'),
    coverImageUrl: readStringField(fields, 'coverImageUrl'),
    coverImageAlt: readStringField(fields, 'coverImageAlt'),
    plannerSeedNotes: readStringField(fields, 'plannerSeedNotes'),
    plannerSuggestedDays: Math.min(14, Math.max(1, readIntField(fields, 'plannerSuggestedDays', 6))),
    bookingTimeline: readMapArrayField<SeasonalBookingPhase>(fields, 'bookingTimeline', [
      'phase',
      'timing',
      'advice',
    ]),
    neighborhoods: readMapArrayField<SeasonalNeighborhood>(fields, 'neighborhoods', [
      'name',
      'city',
      'vibe',
      'bestFor',
      'nightlyTierEstimate',
    ]),
    logisticsPlaybook: readMapArrayField<SeasonalLogisticsTip>(fields, 'logisticsPlaybook', [
      'topic',
      'detail',
    ]),
    budgetTiers: readMapArrayField<SeasonalBudgetTier>(fields, 'budgetTiers', [
      'tier',
      'nightlyStay',
      'dailyFoodTransit',
      'eventExtras',
    ]),
    highlights: readStringArrayField(fields, 'highlights'),
    faqs: readMapArrayField<SeasonalFaq>(fields, 'faqs', ['question', 'answer']),
    status: 'published',
    createdAt: readStringField(fields, 'createdAt', docObj.createTime || ''),
    updatedAt: readStringField(fields, 'updatedAt', docObj.updateTime || ''),
  };
}

async function fetchPublishedHubsFromFirestore(): Promise<SeasonalHub[]> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      PROJECT_ID
    )}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery?key=${encodeURIComponent(API_KEY)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'seasonal_hubs' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: 100,
        },
      }),
    });

    if (!res.ok) {
      return [];
    }

    const rows = (await res.json()) as any[];
    if (!Array.isArray(rows)) return [];

    const hubs = rows
      .map((row) => decodeFirestoreSeasonalHub(row?.document))
      .filter((hub): hub is SeasonalHub => hub !== null);

    return sortSeasonalHubsByUpcoming(hubs);
  } catch (err) {
    console.error('[Seasons Server] Failed querying published seasonal_hubs:', err);
    return [];
  }
}

/**
 * Returns published Firestore seasonal hubs merged with any unseeded starter hubs,
 * preserving Firestore overrides when slugs match.
 */
export async function getPublishedSeasonalHubs(): Promise<SeasonalHub[]> {
  const firestoreHubs = await fetchPublishedHubsFromFirestore();
  if (firestoreHubs.length === 0) {
    return sortSeasonalHubsByUpcoming(STARTER_SEASONAL_HUBS);
  }

  const publishedSlugs = new Set(firestoreHubs.map((hub) => hub.slug));
  const merged = [
    ...firestoreHubs,
    ...STARTER_SEASONAL_HUBS.filter((starter) => !publishedSlugs.has(starter.slug)),
  ];
  return sortSeasonalHubsByUpcoming(merged);
}

/**
 * Fetch a single published seasonal hub by slug for SSR metadata, JSON-LD, and page rendering.
 */
export async function getPublishedSeasonalHubBySlug(slug: string): Promise<SeasonalHub | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) {
    return null;
  }

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      PROJECT_ID
    )}/databases/${encodeURIComponent(DATABASE_ID)}/documents/seasonal_hubs/${encodeURIComponent(
      normalized
    )}?key=${encodeURIComponent(API_KEY)}`;

    const res = await fetch(docUrl, { cache: 'no-store' });
    if (res.ok) {
      const docJson = await res.json();
      return decodeFirestoreSeasonalHub(docJson);
    }

    // HTTP 403 means a draft exists under that slug in Firestore -> keep hidden from public
    if (res.status === 403) {
      return null;
    }
  } catch (err) {
    console.error('[Seasons Server] Failed reading single seasonal hub:', err);
  }

  return STARTER_SEASONAL_HUBS.find((h) => h.slug === normalized) || null;
}

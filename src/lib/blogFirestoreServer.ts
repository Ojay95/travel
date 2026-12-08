import firebaseConfig from '@/firebase-applet-config.json';
import { BlogCategory, BlogPost } from '../types';
import { STARTER_BLOG_POSTS } from './blogSeed';

const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
const API_KEY = firebaseConfig.apiKey;

function normalizeCategory(raw: unknown): BlogCategory {
  if (
    raw === 'Destination Guides' ||
    raw === 'Budget Tips' ||
    raw === 'Itineraries' ||
    raw === 'Travel Logistics'
  ) {
    return raw;
  }
  return 'Destination Guides';
}

function readStringField(fields: Record<string, any> | undefined, key: string, fallback = ''): string {
  const v = fields?.[key];
  if (!v) return fallback;
  if (typeof v.stringValue === 'string') return v.stringValue;
  if (typeof v.timestampValue === 'string') return v.timestampValue;
  return fallback;
}

function readIntField(fields: Record<string, any> | undefined, key: string, fallback = 3): number {
  const v = fields?.[key];
  if (!v) return fallback;
  const raw = v.integerValue ?? v.doubleValue;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

function readStringArrayField(fields: Record<string, any> | undefined, key: string): string[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((item: any) => (typeof item?.stringValue === 'string' ? item.stringValue.trim() : ''))
    .filter(Boolean);
}

function decodeFirestoreBlogDocument(docObj: any): BlogPost | null {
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

  return {
    id: docId || slug,
    slug,
    title,
    excerpt: readStringField(fields, 'excerpt'),
    contentMarkdown: readStringField(fields, 'contentMarkdown'),
    category: normalizeCategory(readStringField(fields, 'category')),
    tags: readStringArrayField(fields, 'tags'),
    featuredDestination: readStringField(fields, 'featuredDestination'),
    coverImageUrl: readStringField(fields, 'coverImageUrl'),
    coverImageAlt: readStringField(fields, 'coverImageAlt'),
    seoTitle: readStringField(fields, 'seoTitle', title),
    seoDescription: readStringField(fields, 'seoDescription'),
    authorName: readStringField(fields, 'authorName', 'Aventtur Editorial'),
    readingTimeMinutes: readIntField(fields, 'readingTimeMinutes', 4),
    status: 'published',
    publishedAt: readStringField(fields, 'publishedAt'),
    createdAt: readStringField(fields, 'createdAt', docObj.createTime || ''),
    updatedAt: readStringField(fields, 'updatedAt', docObj.updateTime || ''),
  };
}

async function fetchPublishedPostsFromFirestore(): Promise<BlogPost[]> {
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
          from: [{ collectionId: 'blog_posts' }],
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

    return rows
      .map((row) => decodeFirestoreBlogDocument(row?.document))
      .filter((post): post is BlogPost => post !== null)
      .sort((a, b) => {
        const timeA = new Date(a.publishedAt || a.updatedAt || a.createdAt || 0).getTime();
        const timeB = new Date(b.publishedAt || b.updatedAt || b.createdAt || 0).getTime();
        return timeB - timeA;
      });
  } catch (err) {
    console.error('[Blog Server] Failed querying published blog_posts:', err);
    return [];
  }
}

/**
 * Returns published Firestore articles, falling back to starter SEO guides only while
 * no published Firestore articles exist yet.
 */
export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  const firestorePosts = await fetchPublishedPostsFromFirestore();
  if (firestorePosts.length > 0) {
    return firestorePosts;
  }
  return STARTER_BLOG_POSTS;
}

/**
 * Fetch a single published article by slug for SSR metadata, JSON-LD, and article rendering.
 */
export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) {
    return null;
  }

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      PROJECT_ID
    )}/databases/${encodeURIComponent(DATABASE_ID)}/documents/blog_posts/${encodeURIComponent(
      normalized
    )}?key=${encodeURIComponent(API_KEY)}`;

    const res = await fetch(docUrl, { cache: 'no-store' });
    if (res.ok) {
      const docJson = await res.json();
      return decodeFirestoreBlogDocument(docJson);
    }

    // HTTP 403 means a draft exists under that slug in Firestore -> keep hidden from public
    if (res.status === 403) {
      return null;
    }
  } catch (err) {
    console.error('[Blog Server] Failed reading single blog post:', err);
  }

  // Fall back to starter articles only when Firestore has no published posts yet
  const firestorePosts = await fetchPublishedPostsFromFirestore();
  if (firestorePosts.length === 0) {
    return STARTER_BLOG_POSTS.find((p) => p.slug === normalized) || null;
  }

  return null;
}

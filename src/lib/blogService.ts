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
import { BlogCategory, BlogPost, BlogPostInput, BlogStatus } from '../types';
import { STARTER_BLOG_POSTS } from './blogSeed';
import { OperationType } from './firestoreService';

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Destination Guides',
  'Budget Tips',
  'Itineraries',
  'Travel Logistics',
];

function handleBlogFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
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
  console.error('Blog Firestore Error:', JSON.stringify(errInfo));
  throw new Error(error instanceof Error ? error.message : 'Blog database operation failed.');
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

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function estimateReadingTime(markdown: string): number {
  const words = markdown
    .replace(/[#>*_`|\-[\]]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.min(60, Math.ceil(words / 200)));
}

export function validateCoverImageUrl(rawUrl: string): string {
  const clean = clampString(rawUrl, 1024);
  if (!clean) return '';
  if (clean.startsWith('https://') || clean.startsWith('/images/')) {
    return clean;
  }
  throw new Error('Cover image URL must start with https:// or /images/.');
}

function normalizeBlogCategory(cat: unknown): BlogCategory {
  if (
    cat === 'Destination Guides' ||
    cat === 'Budget Tips' ||
    cat === 'Itineraries' ||
    cat === 'Travel Logistics'
  ) {
    return cat;
  }
  return 'Destination Guides';
}

function normalizeBlogStatus(status: unknown): BlogStatus {
  return status === 'published' ? 'published' : 'draft';
}

function mapDocToBlogPost(id: string, data: any): BlogPost {
  return {
    id,
    slug: clampString(data.slug || id, 128),
    title: clampString(data.title, 180),
    excerpt: clampString(data.excerpt, 400),
    contentMarkdown: typeof data.contentMarkdown === 'string' ? data.contentMarkdown.slice(0, 60000) : '',
    category: normalizeBlogCategory(data.category),
    tags: Array.isArray(data.tags)
      ? data.tags
          .filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t: string) => t.trim().slice(0, 40))
          .slice(0, 10)
      : [],
    featuredDestination: clampString(data.featuredDestination, 128),
    coverImageUrl: clampString(data.coverImageUrl, 1024),
    coverImageAlt: clampString(data.coverImageAlt, 200),
    seoTitle: clampString(data.seoTitle, 160),
    seoDescription: clampString(data.seoDescription, 260),
    authorName: clampString(data.authorName, 80, 'Aventtur Editorial') || 'Aventtur Editorial',
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' && Number.isFinite(data.readingTimeMinutes)
        ? Math.max(1, Math.min(60, Math.round(data.readingTimeMinutes)))
        : estimateReadingTime(String(data.contentMarkdown || '')),
    status: normalizeBlogStatus(data.status),
    publishedAt: clampString(data.publishedAt, 64),
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

/**
 * Fetch all blog posts (drafts and published) for the authenticated Admin Blog CMS.
 */
export async function getAdminBlogPosts(limitCount = 200): Promise<BlogPost[]> {
  const path = 'blog_posts';
  try {
    const postsRef = collection(db, path);
    const snap = await getDocs(query(postsRef, limit(limitCount)));
    const posts: BlogPost[] = [];
    snap.forEach((docSnap) => {
      posts.push(mapDocToBlogPost(docSnap.id, docSnap.data()));
    });
    return posts.sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  } catch (error) {
    handleBlogFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Save or update a blog post in Firestore adhering strictly to firebase-blueprint.json bounds.
 */
export async function saveBlogPost(input: BlogPostInput, isNew: boolean): Promise<BlogPost> {
  const cleanSlug = slugifyTitle(input.slug || input.title);
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    throw new Error('URL slug must contain lowercase letters, numbers, or hyphens.');
  }

  const cleanTitle = clampString(input.title, 180);
  if (!cleanTitle) {
    throw new Error('Article title is required.');
  }

  const cleanMarkdown = typeof input.contentMarkdown === 'string' ? input.contentMarkdown.trim().slice(0, 60000) : '';
  if (!cleanMarkdown) {
    throw new Error('Article Markdown content is required.');
  }

  const cleanCoverUrl = validateCoverImageUrl(input.coverImageUrl || '');
  const cleanTags = (input.tags || [])
    .map((t) => clampString(t, 40))
    .filter(Boolean)
    .slice(0, 10);

  const cleanStatus = normalizeBlogStatus(input.status);
  const resolvedPublishedAt =
    cleanStatus === 'published'
      ? clampString(input.publishedAt, 64) || new Date().toISOString()
      : clampString(input.publishedAt, 64);

  const readingTimeMinutes = estimateReadingTime(cleanMarkdown);
  const path = `blog_posts/${cleanSlug}`;

  try {
    const docRef = doc(db, 'blog_posts', cleanSlug);

    if (isNew) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        throw new Error(`An article with slug "${cleanSlug}" already exists. Choose a unique slug.`);
      }

      await setDoc(docRef, {
        id: cleanSlug,
        slug: cleanSlug,
        title: cleanTitle,
        excerpt: clampString(input.excerpt, 400),
        contentMarkdown: cleanMarkdown,
        category: normalizeBlogCategory(input.category),
        tags: cleanTags,
        featuredDestination: clampString(input.featuredDestination, 128),
        coverImageUrl: cleanCoverUrl,
        coverImageAlt: clampString(input.coverImageAlt, 200),
        seoTitle: clampString(input.seoTitle || cleanTitle, 160),
        seoDescription: clampString(input.seoDescription || input.excerpt, 260),
        authorName: clampString(input.authorName, 80, 'Aventtur Editorial') || 'Aventtur Editorial',
        readingTimeMinutes,
        status: cleanStatus,
        publishedAt: resolvedPublishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        title: cleanTitle,
        excerpt: clampString(input.excerpt, 400),
        contentMarkdown: cleanMarkdown,
        category: normalizeBlogCategory(input.category),
        tags: cleanTags,
        featuredDestination: clampString(input.featuredDestination, 128),
        coverImageUrl: cleanCoverUrl,
        coverImageAlt: clampString(input.coverImageAlt, 200),
        seoTitle: clampString(input.seoTitle || cleanTitle, 160),
        seoDescription: clampString(input.seoDescription || input.excerpt, 260),
        authorName: clampString(input.authorName, 80, 'Aventtur Editorial') || 'Aventtur Editorial',
        readingTimeMinutes,
        status: cleanStatus,
        publishedAt: resolvedPublishedAt,
        updatedAt: serverTimestamp(),
      });
    }

    const nowIso = new Date().toISOString();
    return {
      id: cleanSlug,
      slug: cleanSlug,
      title: cleanTitle,
      excerpt: clampString(input.excerpt, 400),
      contentMarkdown: cleanMarkdown,
      category: normalizeBlogCategory(input.category),
      tags: cleanTags,
      featuredDestination: clampString(input.featuredDestination, 128),
      coverImageUrl: cleanCoverUrl,
      coverImageAlt: clampString(input.coverImageAlt, 200),
      seoTitle: clampString(input.seoTitle || cleanTitle, 160),
      seoDescription: clampString(input.seoDescription || input.excerpt, 260),
      authorName: clampString(input.authorName, 80, 'Aventtur Editorial') || 'Aventtur Editorial',
      readingTimeMinutes,
      status: cleanStatus,
      publishedAt: resolvedPublishedAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleBlogFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
    throw error;
  }
}

/**
 * Delete a blog post by slug/id (Admin only).
 */
export async function deleteBlogPost(slug: string): Promise<void> {
  const path = `blog_posts/${slug}`;
  try {
    await deleteDoc(doc(db, 'blog_posts', slug));
  } catch (error) {
    handleBlogFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicitly import the 3 starter SEO travel guides into Firestore when requested by the admin.
 */
export async function seedStarterBlogPosts(): Promise<number> {
  let createdCount = 0;
  for (const starter of STARTER_BLOG_POSTS) {
    const docRef = doc(db, 'blog_posts', starter.slug);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await saveBlogPost(
        {
          slug: starter.slug,
          title: starter.title,
          excerpt: starter.excerpt,
          contentMarkdown: starter.contentMarkdown,
          category: starter.category,
          tags: starter.tags,
          featuredDestination: starter.featuredDestination,
          coverImageUrl: starter.coverImageUrl,
          coverImageAlt: starter.coverImageAlt,
          seoTitle: starter.seoTitle,
          seoDescription: starter.seoDescription,
          authorName: starter.authorName,
          status: 'published',
          publishedAt: starter.publishedAt,
        },
        true
      );
      createdCount += 1;
    }
  }
  return createdCount;
}

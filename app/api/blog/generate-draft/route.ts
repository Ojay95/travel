import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { generateContentWithFallback, parseGeminiError } from '@/src/lib/gemini';
import { verifyAdminToken } from '@/src/lib/auth-server';
import { blogDraftLimiter } from '@/src/lib/ratelimit';

const BLOG_DRAFT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Compelling SEO article headline under 95 characters.',
    },
    slug: {
      type: Type.STRING,
      description: 'Lowercase URL-safe hyphenated slug.',
    },
    excerpt: {
      type: Type.STRING,
      description: 'Concise 1-2 sentence article summary under 220 characters.',
    },
    category: {
      type: Type.STRING,
      enum: ['Destination Guides', 'Budget Tips', 'Itineraries', 'Travel Logistics'],
    },
    featuredDestination: {
      type: Type.STRING,
      description: 'Primary city and country in "City, Country" format (or empty string if general travel advice).',
    },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4 to 6 concise SEO topic tags.',
    },
    seoTitle: {
      type: Type.STRING,
      description: 'Search engine meta title under 65 characters.',
    },
    seoDescription: {
      type: Type.STRING,
      description: 'Search engine meta description under 155 characters.',
    },
    coverImageAlt: {
      type: Type.STRING,
      description: 'Descriptive alt text for the article cover photo.',
    },
    contentMarkdown: {
      type: Type.STRING,
      description: 'Complete 800-1300 word travel article formatted in clean Markdown with H2/H3 headings, bullet lists, and a practical planning/budget Markdown table.',
    },
  },
  required: [
    'title',
    'slug',
    'excerpt',
    'category',
    'featuredDestination',
    'tags',
    'seoTitle',
    'seoDescription',
    'coverImageAlt',
    'contentMarkdown',
  ],
};

export async function POST(req: NextRequest) {
  const admin = await verifyAdminToken(req);
  if (!admin) {
    return NextResponse.json(
      { error: 'Administrator authentication is required to generate blog drafts.' },
      { status: 401 }
    );
  }

  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : admin.uid;
  const limitRes = await blogDraftLimiter.limit(ip);
  if (!limitRes.success) {
    return NextResponse.json(
      { error: 'Draft rate limit reached. Please wait a moment before generating another article.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 240) : '';
    const destination = typeof body.destination === 'string' ? body.destination.trim().slice(0, 120) : '';
    const categoryHint = typeof body.category === 'string' ? body.category.trim().slice(0, 40) : 'Destination Guides';
    const angle = typeof body.angle === 'string' ? body.angle.trim().slice(0, 200) : 'Practical, trustworthy editorial travel guide';

    if (!topic && !destination) {
      return NextResponse.json(
        { error: 'Provide an article topic or target destination.' },
        { status: 400 }
      );
    }

    const prompt = `Write a search-optimized editorial travel blog post for Aventtur (an AI travel itinerary and trip budget planner).

Topic: ${topic || `Complete travel guide for ${destination}`}
Featured Destination: ${destination || 'Choose the clearest matching city or leave empty if general'}
Preferred Category: ${categoryHint}
Editorial Angle & Tone: ${angle}

Requirements:
1. Write crisp, practical, human-sounding editorial prose organized with H2 (##) and H3 (###) headings, scannable bullet lists, and one clear Markdown comparison table (e.g., neighborhood/seasonal cost estimates or hotel tiers).
2. Avoid cliché fluff ("hidden gem", "tapestry", "unforgettable journey"). Focus on concrete neighborhood clustering, timing, transport, and realistic cost expectations.
3. Explicitly frame any dollar figures as illustrative planning estimates and remind readers to verify live rates before booking.
4. Keep HTML out of the Markdown body (pure GitHub-Flavored Markdown only).
5. End with a brief closing paragraph inviting readers to customize the route inside Aventtur's trip planner.`;

    const systemInstruction =
      'You are the managing travel editor at Aventtur. Return strict JSON matching the requested schema with rich Markdown prose.';

    const rawText = await generateContentWithFallback(prompt, systemInstruction, BLOG_DRAFT_SCHEMA);
    const parsed = JSON.parse(rawText);

    return NextResponse.json({
      draft: parsed,
    });
  } catch (err: any) {
    console.error('[Blog Generate Draft] Error:', err);
    return NextResponse.json(
      { error: parseGeminiError(err) },
      { status: 500 }
    );
  }
}

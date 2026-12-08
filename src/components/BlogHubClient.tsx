'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Search } from 'lucide-react';
import { BlogCategory, BlogPost } from '../types';
import BlogCoverImage from './BlogCoverImage';

interface BlogHubClientProps {
  posts: BlogPost[];
}

const CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Destination Guides',
  'Itineraries',
  'Budget Tips',
  'Travel Logistics',
];

function formatPubDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return 'Editorial Guide';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function BlogHubClient({ posts }: BlogHubClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.featuredDestination.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, selectedCategory, searchQuery]);

  const leadPost = filteredPosts[0] ?? null;
  const gridPosts = filteredPosts.slice(1);

  return (
    <div className="space-y-10">
      {/* Interactive Category Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div
          role="tablist"
          aria-label="Filter articles by category"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl overflow-x-auto max-w-full self-start"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cities, budgets, guides..."
            aria-label="Search travel blog articles"
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl py-16 px-6 text-center space-y-3">
          <Compass className="w-6 h-6 text-slate-400 mx-auto" />
          <h2 className="text-base font-display font-bold text-slate-900">
            No matching travel guides found
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try resetting your category filter or searching another destination name.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer"
          >
            Show All Articles
          </button>
        </div>
      ) : (
        <>
          {/* Tier 1: Lead Story Spotlight */}
          {leadPost && (
            <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <Link
                href={`/blog/${leadPost.slug}`}
                className="lg:col-span-7 block aspect-video lg:aspect-auto lg:min-h-[340px] bg-slate-100 overflow-hidden"
              >
                <BlogCoverImage
                  src={leadPost.coverImageUrl}
                  alt={leadPost.coverImageAlt || leadPost.title}
                  title={leadPost.title}
                  category={leadPost.category}
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                />
              </Link>

              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-blue-700">{leadPost.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPubDate(leadPost.publishedAt || leadPost.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{leadPost.readingTimeMinutes} min read</span>
                  </div>

                  <Link href={`/blog/${leadPost.slug}`} className="block group">
                    <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 group-hover:text-blue-600 transition-colors text-balance">
                      {leadPost.title}
                    </h2>
                  </Link>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {leadPost.excerpt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                  <Link
                    href={`/blog/${leadPost.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Read Full Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {leadPost.featuredDestination && (
                    <Link
                      href={`/?destination=${encodeURIComponent(leadPost.featuredDestination)}`}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Plan {leadPost.featuredDestination.split(',')[0]} Trip</span>
                    </Link>
                  )}
                </div>
              </div>
            </article>
          )}

          {/* Tier 2: Secondary Editorial Grid */}
          {gridPosts.length > 0 && (
            <section
              aria-label="Published travel articles"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {gridPosts.map((post) => (
                <article
                  key={post.slug}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="block aspect-video bg-slate-100 overflow-hidden"
                    >
                      <BlogCoverImage
                        src={post.coverImageUrl}
                        alt={post.coverImageAlt || post.title}
                        title={post.title}
                        category={post.category}
                        className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                      />
                    </Link>

                    <div className="p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-blue-700">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatPubDate(post.publishedAt || post.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{post.readingTimeMinutes} min read</span>
                      </div>

                      <Link href={`/blog/${post.slug}`} className="block group">
                        <h3 className="text-lg font-display font-bold text-slate-950 group-hover:text-blue-600 transition-colors leading-snug text-balance">
                          {post.title}
                        </h3>
                      </Link>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {post.featuredDestination && (
                      <Link
                        href={`/?destination=${encodeURIComponent(post.featuredDestination)}`}
                        className="text-slate-500 hover:text-slate-900 font-medium truncate max-w-[160px]"
                      >
                        Plan {post.featuredDestination.split(',')[0]} &rarr;
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

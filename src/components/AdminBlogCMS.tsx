'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  FilePlus2,
  Globe,
  Image as ImageIcon,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { BlogCategory, BlogPost, BlogStatus } from '../types';
import {
  BLOG_CATEGORIES,
  deleteBlogPost,
  estimateReadingTime,
  getAdminBlogPosts,
  saveBlogPost,
  seedStarterBlogPosts,
  slugifyTitle,
} from '../lib/blogService';
import { EDITORIAL_COVER_PRESETS } from '../lib/blogCovers';
import BlogMarkdown from './BlogMarkdown';
import BlogCoverImage from './BlogCoverImage';

interface AdminBlogCMSProps {
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

interface EditorFormState {
  title: string;
  slug: string;
  slugTouched: boolean;
  excerpt: string;
  contentMarkdown: string;
  category: BlogCategory;
  tagsInput: string;
  featuredDestination: string;
  coverImageUrl: string;
  coverImageAlt: string;
  seoTitle: string;
  seoDescription: string;
  authorName: string;
  status: BlogStatus;
  publishedAt: string;
}

const EMPTY_FORM: EditorFormState = {
  title: '',
  slug: '',
  slugTouched: false,
  excerpt: '',
  contentMarkdown: `## Overview

Share practical planning context, timing advice, and neighborhood logistics here.

## Estimated Planning Costs

| Category | Budget Tier | Midrange Tier |
| :--- | :--- | :--- |
| Lodging (per night) | $65 – $110 | $150 – $240 |
| Daily Meals | $25 – $40 | $55 – $90 |
`,
  category: 'Destination Guides',
  tagsInput: '',
  featuredDestination: '',
  coverImageUrl: '/images/destinations/kyoto-japan.webp',
  coverImageAlt: '',
  seoTitle: '',
  seoDescription: '',
  authorName: 'Aventtur Editorial',
  status: 'draft',
  publishedAt: '',
};

export default function AdminBlogCMS({ onNotifySuccess, onNotifyError }: AdminBlogCMSProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Editor state
  const [editorMode, setEditorMode] = useState<'list' | 'edit'>('list');
  const [isNewPost, setIsNewPost] = useState(true);
  const [form, setForm] = useState<EditorFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [editorPane, setEditorPane] = useState<'split' | 'write' | 'preview'>('split');

  // AI Draft Helper state
  const [showAiHelper, setShowAiHelper] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiDestination, setAiDestination] = useState('');
  const [aiCategory, setAiCategory] = useState<BlogCategory>('Destination Guides');
  const [aiAngle, setAiAngle] = useState('Practical neighborhood routes, shoulder-season timing, and honest budget tiers');
  const [generatingDraft, setGeneratingDraft] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAdminBlogPosts(200);
      setPosts(list);
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to load blog posts.');
    } finally {
      setLoading(false);
    }
  }, [onNotifyError]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.featuredDestination.toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published').length;
    const drafts = posts.filter((p) => p.status === 'draft').length;
    return { total: posts.length, published, drafts };
  }, [posts]);

  const openNewArticle = () => {
    setIsNewPost(true);
    setForm({ ...EMPTY_FORM });
    setShowAiHelper(true);
    setEditorMode('edit');
  };

  const openEditArticle = (post: BlogPost) => {
    setIsNewPost(false);
    setForm({
      title: post.title,
      slug: post.slug,
      slugTouched: true,
      excerpt: post.excerpt,
      contentMarkdown: post.contentMarkdown,
      category: post.category,
      tagsInput: post.tags.join(', '),
      featuredDestination: post.featuredDestination,
      coverImageUrl: post.coverImageUrl,
      coverImageAlt: post.coverImageAlt,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      authorName: post.authorName || 'Aventtur Editorial',
      status: post.status,
      publishedAt: post.publishedAt,
    });
    setShowAiHelper(false);
    setEditorMode('edit');
  };

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: isNewPost && !prev.slugTouched ? slugifyTitle(val) : prev.slug,
      seoTitle: prev.seoTitle ? prev.seoTitle : val.slice(0, 160),
    }));
  };

  const handleSave = async (targetStatus?: BlogStatus) => {
    const effectiveStatus = targetStatus ?? form.status;
    setSaving(true);
    try {
      const parsedTags = form.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      const saved = await saveBlogPost(
        {
          slug: form.slug || slugifyTitle(form.title),
          title: form.title,
          excerpt: form.excerpt,
          contentMarkdown: form.contentMarkdown,
          category: form.category,
          tags: parsedTags,
          featuredDestination: form.featuredDestination,
          coverImageUrl: form.coverImageUrl,
          coverImageAlt: form.coverImageAlt || form.title,
          seoTitle: form.seoTitle || form.title,
          seoDescription: form.seoDescription || form.excerpt,
          authorName: form.authorName || 'Aventtur Editorial',
          status: effectiveStatus,
          publishedAt:
            effectiveStatus === 'published'
              ? form.publishedAt || new Date().toISOString()
              : form.publishedAt,
        },
        isNewPost
      );

      setPosts((prev) => {
        const filtered = prev.filter((p) => p.slug !== saved.slug);
        return [saved, ...filtered];
      });
      setIsNewPost(false);
      setForm((prev) => ({
        ...prev,
        slug: saved.slug,
        slugTouched: true,
        status: saved.status,
        publishedAt: saved.publishedAt,
      }));
      onNotifySuccess(
        effectiveStatus === 'published'
          ? `Published "${saved.title}" to /blog/${saved.slug}`
          : `Saved draft "${saved.title}"`
      );
    } catch (err: any) {
      onNotifyError(err?.message || 'Unable to save blog article.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleStatus = async (post: BlogPost) => {
    const nextStatus: BlogStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const updated = await saveBlogPost(
        {
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          contentMarkdown: post.contentMarkdown,
          category: post.category,
          tags: post.tags,
          featuredDestination: post.featuredDestination,
          coverImageUrl: post.coverImageUrl,
          coverImageAlt: post.coverImageAlt,
          seoTitle: post.seoTitle,
          seoDescription: post.seoDescription,
          authorName: post.authorName,
          status: nextStatus,
          publishedAt:
            nextStatus === 'published'
              ? post.publishedAt || new Date().toISOString()
              : post.publishedAt,
        },
        false
      );
      setPosts((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      onNotifySuccess(
        nextStatus === 'published'
          ? `Published "${updated.title}".`
          : `Moved "${updated.title}" back to Draft.`
      );
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to update publication status.');
    }
  };

  const handleDelete = async (slug: string) => {
    try {
      await deleteBlogPost(slug);
      setPosts((prev) => prev.filter((p) => p.slug !== slug));
      setConfirmDeleteSlug(null);
      if (editorMode === 'edit' && form.slug === slug) {
        setEditorMode('list');
      }
      onNotifySuccess('Deleted article.');
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to delete article.');
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    try {
      const count = await seedStarterBlogPosts();
      await loadPosts();
      onNotifySuccess(
        count > 0
          ? `Imported ${count} starter SEO travel guide${count === 1 ? '' : 's'} into Blog CMS.`
          : 'Starter guides are already in your Blog CMS.'
      );
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to import starter guides.');
    } finally {
      setSeeding(false);
    }
  };

  const handleGenerateAiDraft = async () => {
    if (!aiTopic.trim() && !aiDestination.trim()) {
      onNotifyError('Enter an article topic or target city for the AI Draft Helper.');
      return;
    }

    setGeneratingDraft(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Your admin session expired. Please sign in again.');
      }

      const res = await fetch('/api/blog/generate-draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topic: aiTopic.trim(),
          destination: aiDestination.trim(),
          category: aiCategory,
          angle: aiAngle.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI draft.');
      }

      const draft = data.draft;
      if (!draft) {
        throw new Error('AI returned an empty draft.');
      }

      // Match a cover preset if destination contains a known city name
      const destLower = String(draft.featuredDestination || aiDestination || '').toLowerCase();
      const matchedPreset = EDITORIAL_COVER_PRESETS.find((preset) =>
        destLower.includes(preset.id.replace('-', ' ')) || destLower.includes(preset.label.split(',')[0].toLowerCase())
      );

      setForm((prev) => ({
        ...prev,
        title: String(draft.title || prev.title).slice(0, 180),
        slug: isNewPost && !prev.slugTouched ? slugifyTitle(String(draft.slug || draft.title || prev.slug)) : prev.slug,
        excerpt: String(draft.excerpt || prev.excerpt).slice(0, 400),
        category: BLOG_CATEGORIES.includes(draft.category) ? draft.category : prev.category,
        featuredDestination: String(draft.featuredDestination ?? aiDestination ?? prev.featuredDestination).slice(0, 128),
        tagsInput: Array.isArray(draft.tags) ? draft.tags.slice(0, 8).join(', ') : prev.tagsInput,
        seoTitle: String(draft.seoTitle || draft.title || prev.seoTitle).slice(0, 160),
        seoDescription: String(draft.seoDescription || draft.excerpt || prev.seoDescription).slice(0, 260),
        coverImageAlt: String(draft.coverImageAlt || draft.title || prev.coverImageAlt).slice(0, 200),
        coverImageUrl: matchedPreset ? matchedPreset.url : prev.coverImageUrl,
        contentMarkdown: String(draft.contentMarkdown || prev.contentMarkdown),
      }));

      setShowAiHelper(false);
      onNotifySuccess('AI SEO draft loaded into the editor. Review and customize before publishing.');
    } catch (err: any) {
      onNotifyError(err?.message || 'AI draft generation failed.');
    } finally {
      setGeneratingDraft(false);
    }
  };

  const insertMarkdownSnippet = (snippet: string) => {
    setForm((prev) => ({
      ...prev,
      contentMarkdown: `${prev.contentMarkdown.trimEnd()}\n\n${snippet}\n`,
    }));
  };

  const currentReadingMinutes = useMemo(
    () => estimateReadingTime(form.contentMarkdown),
    [form.contentMarkdown]
  );

  const currentWordCount = useMemo(
    () =>
      form.contentMarkdown
        .replace(/[#>*_`|\-[\]]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    [form.contentMarkdown]
  );

  if (editorMode === 'edit') {
    return (
      <div className="space-y-6">
        {/* Top Editor Action Bar */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setEditorMode('list')}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Articles</span>
            </button>
            <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
              {isNewPost ? 'New Article' : `/blog/${form.slug}`} · {currentWordCount} words · {currentReadingMinutes} min read
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowAiHelper((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                showAiHelper
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>AI Draft Helper</span>
            </button>

            {!isNewPost && form.status === 'published' && form.slug && (
              <Link
                href={`/blog/${form.slug}`}
                target="_blank"
                className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Live</span>
              </Link>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{saving ? 'Publishing...' : form.status === 'published' ? 'Update Published' : 'Publish Article'}</span>
            </button>
          </div>
        </div>

        {/* AI SEO Draft Helper Drawer */}
        {showAiHelper && (
          <section className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-display font-bold text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>AI SEO Article Draft Helper</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate a structured Markdown draft, meta title, meta description, tags, and budget table for your editorial review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAiHelper(false)}
                aria-label="Close AI helper"
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Article Topic or Keyword</label>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g., 5 Days in Lisbon on a Midrange Budget"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Featured City (for Planner CTA)</label>
                <input
                  type="text"
                  value={aiDestination}
                  onChange={(e) => setAiDestination(e.target.value)}
                  placeholder="e.g., Lisbon, Portugal"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={aiCategory}
                  onChange={(e) => setAiCategory(e.target.value as BlogCategory)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Editorial Angle</label>
                <input
                  type="text"
                  value={aiAngle}
                  onChange={(e) => setAiAngle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="button"
                disabled={generatingDraft}
                onClick={handleGenerateAiDraft}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generatingDraft ? 'Drafting Article...' : 'Generate AI Draft'}</span>
              </button>
            </div>
          </section>
        )}

        {/* Article Metadata & Cover Controls */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Article Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="7 Days in Kyoto: Neighborhood Routes & Realistic Daily Budget"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as BlogCategory }))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {BLOG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    URL Slug {!isNewPost && <span className="text-slate-400 font-normal">(locked)</span>}
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    disabled={!isNewPost}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        slug: slugifyTitle(e.target.value),
                        slugTouched: true,
                      }))
                    }
                    placeholder="7-days-in-kyoto-guide"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Featured City (Planner CTA)
                  </label>
                  <input
                    type="text"
                    value={form.featuredDestination}
                    onChange={(e) => setForm((p) => ({ ...p, featuredDestination: e.target.value }))}
                    placeholder="Kyoto, Japan"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Author Byline</label>
                  <input
                    type="text"
                    value={form.authorName}
                    onChange={(e) => setForm((p) => ({ ...p, authorName: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Excerpt / Card Summary
                </label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))}
                  placeholder="Concise summary shown on the /blog index and social preview..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">SEO Title</label>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {form.seoTitle.length}/65
                    </span>
                  </div>
                  <input
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
                    placeholder="Concise search result title"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Topics / Tags (comma-separated)</label>
                  </div>
                  <input
                    type="text"
                    value={form.tagsInput}
                    onChange={(e) => setForm((p) => ({ ...p, tagsInput: e.target.value }))}
                    placeholder="Kyoto, Japan, Budget Travel"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">SEO Meta Description</label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {form.seoDescription.length}/155
                  </span>
                </div>
                <input
                  type="text"
                  value={form.seoDescription}
                  onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
                  placeholder="Search snippet under 155 characters..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {/* Cover Image URL + Editorial Library Column */}
            <div className="lg:col-span-4 space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Cover Image</span>
                </span>
                <span className="text-[11px] text-slate-400">16:9 recommended</span>
              </div>

              <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <BlogCoverImage
                  src={form.coverImageUrl}
                  alt={form.coverImageAlt || form.title || 'Article cover preview'}
                  title={form.title || 'Article Preview'}
                  category={form.category}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom Image URL (https:// or /images/...)
                </label>
                <input
                  type="text"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, coverImageUrl: e.target.value }))}
                  placeholder="https://... or /images/destinations/kyoto-japan.webp"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cover Alt Text</label>
                <input
                  type="text"
                  value={form.coverImageAlt}
                  onChange={(e) => setForm((p) => ({ ...p, coverImageAlt: e.target.value }))}
                  placeholder="Describe the cover image for SEO & screen readers"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  Built-In Editorial Covers
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {EDITORIAL_COVER_PRESETS.map((preset) => {
                    const selected = form.coverImageUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            coverImageUrl: preset.url,
                            coverImageAlt: p.coverImageAlt || preset.defaultAlt,
                          }))
                        }
                        className={`aspect-video rounded overflow-hidden border transition cursor-pointer ${
                          selected
                            ? 'border-blue-600 ring-2 ring-blue-600/30'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Paste any HTTPS image URL or pick a built-in travel cover above. AI cover generation can be added later when a billed Gemini key is enabled.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Split-Pane Markdown Composer + Live Preview */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('## Section Heading')}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-mono text-slate-700 cursor-pointer"
              >
                H2
              </button>
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('### Subheading')}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-mono text-slate-700 cursor-pointer"
              >
                H3
              </button>
              <button
                type="button"
                onClick={() => insertMarkdownSnippet('- Key planning tip')}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-mono text-slate-700 cursor-pointer"
              >
                List
              </button>
              <button
                type="button"
                onClick={() =>
                  insertMarkdownSnippet(
                    '| Item | Budget | Midrange |\n| :--- | :--- | :--- |\n| Stay | $75/night | $165/night |'
                  )
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-mono text-slate-700 cursor-pointer"
              >
                Cost Table
              </button>
              <button
                type="button"
                onClick={() =>
                  insertMarkdownSnippet(
                    `[Plan your ${form.featuredDestination || 'next'} trip with Aventtur](/?destination=${encodeURIComponent(
                      form.featuredDestination || 'Kyoto, Japan'
                    )})`
                  )
                }
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-xs font-medium text-blue-700 cursor-pointer"
              >
                + Planner Link
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-lg">
              {(['split', 'write', 'preview'] as const).map((pane) => (
                <button
                  key={pane}
                  type="button"
                  onClick={() => setEditorPane(pane)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition cursor-pointer ${
                    editorPane === pane
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {pane}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`grid ${
              editorPane === 'split' ? 'grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200' : 'grid-cols-1'
            }`}
          >
            {editorPane !== 'preview' && (
              <div className="p-4">
                <label className="block text-xs font-semibold text-slate-500 mb-2">
                  Markdown Source
                </label>
                <textarea
                  value={form.contentMarkdown}
                  onChange={(e) => setForm((p) => ({ ...p, contentMarkdown: e.target.value }))}
                  rows={22}
                  placeholder="Write your travel guide in Markdown..."
                  className="w-full font-mono text-xs leading-relaxed text-slate-900 bg-slate-50/50 border border-slate-200 rounded-lg p-3.5 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y min-h-[480px]"
                />
              </div>
            )}

            {editorPane !== 'write' && (
              <div className="p-6 bg-white max-h-[600px] overflow-y-auto">
                <div className="text-xs font-semibold text-slate-400 mb-4 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Reader Preview</span>
                </div>
                <div className="max-w-2xl space-y-4">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>{form.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentReadingMinutes} min read</span>
                    {form.featuredDestination && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{form.featuredDestination}</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-2xl font-display font-bold text-slate-950 text-balance">
                    {form.title || 'Untitled Article'}
                  </h2>
                  {form.excerpt && (
                    <p className="text-sm text-slate-600 leading-relaxed">{form.excerpt}</p>
                  )}
                  <hr className="border-slate-200" />
                  <BlogMarkdown content={form.contentMarkdown} />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact CMS Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Blog Articles</span>
            <BookOpen className="w-4 h-4 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
            {stats.total}
          </div>
          <p className="mt-1 text-xs text-slate-500">Stored in Firestore CMS</p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Published &amp; Indexed</span>
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
            {stats.published}
          </div>
          <p className="mt-1 text-xs text-slate-500">Live in /blog &amp; /sitemap.xml</p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Saved Drafts</span>
            <Pencil className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
            {stats.drafts}
          </div>
          <p className="mt-1 text-xs text-slate-500">Hidden from public visitors</p>
        </div>
      </section>

      {/* Articles Toolbar & Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
              {(['all', 'published', 'draft'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap ${
                    statusFilter === statusKey
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {statusKey === 'all' ? `All (${stats.total})` : statusKey === 'published' ? `Published (${stats.published})` : `Drafts (${stats.drafts})`}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, slug, city..."
                className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 w-56"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {seeding ? 'Importing...' : 'Import 3 Starter Guides'}
            </button>

            <button
              type="button"
              onClick={openNewArticle}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New Article</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-4 space-y-2.5">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                {posts.length === 0 ? 'No custom blog articles in CMS yet' : 'No matching articles'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {posts.length === 0
                  ? 'Write an original SEO article with the AI Draft Helper, or import the 3 starter destination guides to customize and publish.'
                  : 'Try clearing your status filter or search query.'}
              </p>
              {posts.length === 0 && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={openNewArticle}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Write First Article
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedStarters}
                    className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Import 3 Starter Guides
                  </button>
                </div>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-slate-500 bg-slate-50 border-b border-slate-200">
                  <th className="py-2.5 px-4 font-semibold">Article &amp; Slug</th>
                  <th className="py-2.5 px-4 font-semibold">Category</th>
                  <th className="py-2.5 px-4 font-semibold">Featured City</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Updated</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPosts.map((post) => {
                  const isDeleting = confirmDeleteSlug === post.slug;
                  return (
                    <tr key={post.slug} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-semibold text-slate-900 truncate">{post.title}</div>
                        <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">
                          /blog/{post.slug} · {post.readingTimeMinutes} min read
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{post.category}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {post.featuredDestination || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            post.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {post.status === 'published' ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Published</span>
                            </>
                          ) : (
                            <span>Draft</span>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {new Date(post.updatedAt || post.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {post.status === 'published' && (
                            <Link
                              href={`/blog/${post.slug}`}
                              target="_blank"
                              className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Live</span>
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditArticle(post)}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-800 font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickToggleStatus(post)}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 cursor-pointer"
                          >
                            {post.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          {isDeleting ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(post.slug)}
                                className="px-2 py-1 bg-red-600 text-white rounded font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSlug(null)}
                                className="px-2 py-1 bg-slate-100 text-slate-700 rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${post.title}`}
                              onClick={() => setConfirmDeleteSlug(post.slug)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

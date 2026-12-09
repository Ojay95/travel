'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  FilePlus2,
  Globe,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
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
import { EDITORIAL_COVER_PRESETS } from '../lib/blogCovers';
import { slugifyTitle } from '../lib/blogService';
import { SEASON_REGIONS, formatMonthsList } from '../lib/seasonalSeed';
import {
  deleteSeasonalHub,
  getAdminSeasonalHubs,
  saveSeasonalHub,
  seedStarterSeasonalHubs,
} from '../lib/seasonalService';
import BlogCoverImage from './BlogCoverImage';

interface AdminSeasonalCMSProps {
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

const MONTH_OPTIONS = [
  { num: 1, label: 'Jan' },
  { num: 2, label: 'Feb' },
  { num: 3, label: 'Mar' },
  { num: 4, label: 'Apr' },
  { num: 5, label: 'May' },
  { num: 6, label: 'Jun' },
  { num: 7, label: 'Jul' },
  { num: 8, label: 'Aug' },
  { num: 9, label: 'Sep' },
  { num: 10, label: 'Oct' },
  { num: 11, label: 'Nov' },
  { num: 12, label: 'Dec' },
];

interface SeasonalFormState {
  title: string;
  slug: string;
  slugTouched: boolean;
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
  highlightsText: string;
  faqs: SeasonalFaq[];
  status: BlogStatus;
}

const EMPTY_SEASONAL_FORM: SeasonalFormState = {
  title: '',
  slug: '',
  slugTouched: false,
  seasonTag: '',
  region: 'Africa',
  countries: '',
  featuredDestination: '',
  peakMonths: [12],
  peakWindowLabel: '',
  bestBookingWindow: '',
  tagline: '',
  overview: '',
  coverImageUrl: '/images/seasons/detty-december-lagos.jpg',
  coverImageAlt: '',
  plannerSeedNotes: '',
  plannerSuggestedDays: 6,
  bookingTimeline: [{ phase: '', timing: '', advice: '' }],
  neighborhoods: [{ name: '', city: '', vibe: '', bestFor: '', nightlyTierEstimate: '' }],
  logisticsPlaybook: [{ topic: '', detail: '' }],
  budgetTiers: [
    { tier: 'Budget', nightlyStay: '', dailyFoodTransit: '', eventExtras: '' },
    { tier: 'Midrange', nightlyStay: '', dailyFoodTransit: '', eventExtras: '' },
  ],
  highlightsText: '',
  faqs: [{ question: '', answer: '' }],
  status: 'draft',
};

export default function AdminSeasonalCMS({
  onNotifySuccess,
  onNotifyError,
}: AdminSeasonalCMSProps) {
  const [hubs, setHubs] = useState<SeasonalHub[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [editorMode, setEditorMode] = useState<'list' | 'edit'>('list');
  const [isNewHub, setIsNewHub] = useState(true);
  const [form, setForm] = useState<SeasonalFormState>(EMPTY_SEASONAL_FORM);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  const loadHubs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAdminSeasonalHubs(100);
      setHubs(list);
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to load seasonal hubs.');
    } finally {
      setLoading(false);
    }
  }, [onNotifyError]);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  const filteredHubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hubs.filter((hub) => {
      if (statusFilter !== 'all' && hub.status !== statusFilter) return false;
      if (!q) return true;
      return (
        hub.title.toLowerCase().includes(q) ||
        hub.seasonTag.toLowerCase().includes(q) ||
        hub.region.toLowerCase().includes(q) ||
        hub.countries.toLowerCase().includes(q) ||
        hub.slug.toLowerCase().includes(q)
      );
    });
  }, [hubs, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const published = hubs.filter((h) => h.status === 'published').length;
    const drafts = hubs.filter((h) => h.status === 'draft').length;
    return { total: hubs.length, published, drafts };
  }, [hubs]);

  const openNewHub = () => {
    setIsNewHub(true);
    setForm({ ...EMPTY_SEASONAL_FORM });
    setEditorMode('edit');
  };

  const openEditHub = (hub: SeasonalHub) => {
    setIsNewHub(false);
    setForm({
      title: hub.title,
      slug: hub.slug,
      slugTouched: true,
      seasonTag: hub.seasonTag,
      region: hub.region,
      countries: hub.countries,
      featuredDestination: hub.featuredDestination,
      peakMonths: hub.peakMonths.length > 0 ? hub.peakMonths : [12],
      peakWindowLabel: hub.peakWindowLabel,
      bestBookingWindow: hub.bestBookingWindow,
      tagline: hub.tagline,
      overview: hub.overview,
      coverImageUrl: hub.coverImageUrl,
      coverImageAlt: hub.coverImageAlt,
      plannerSeedNotes: hub.plannerSeedNotes,
      plannerSuggestedDays: hub.plannerSuggestedDays,
      bookingTimeline:
        hub.bookingTimeline.length > 0 ? hub.bookingTimeline : [{ phase: '', timing: '', advice: '' }],
      neighborhoods:
        hub.neighborhoods.length > 0
          ? hub.neighborhoods
          : [{ name: '', city: '', vibe: '', bestFor: '', nightlyTierEstimate: '' }],
      logisticsPlaybook:
        hub.logisticsPlaybook.length > 0 ? hub.logisticsPlaybook : [{ topic: '', detail: '' }],
      budgetTiers:
        hub.budgetTiers.length > 0
          ? hub.budgetTiers
          : [{ tier: 'Midrange', nightlyStay: '', dailyFoodTransit: '', eventExtras: '' }],
      highlightsText: hub.highlights.join('\n'),
      faqs: hub.faqs.length > 0 ? hub.faqs : [{ question: '', answer: '' }],
      status: hub.status,
    });
    setEditorMode('edit');
  };

  const togglePeakMonth = (monthNum: number) => {
    setForm((prev) => {
      const exists = prev.peakMonths.includes(monthNum);
      if (exists) {
        const next = prev.peakMonths.filter((m) => m !== monthNum);
        return { ...prev, peakMonths: next.length > 0 ? next : [monthNum] };
      }
      return { ...prev, peakMonths: [...prev.peakMonths, monthNum].sort((a, b) => a - b) };
    });
  };

  const handleSave = async (targetStatus: BlogStatus) => {
    setSaving(true);
    try {
      const highlights = form.highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const saved = await saveSeasonalHub(
        {
          slug: form.slug || slugifyTitle(form.seasonTag || form.title),
          title: form.title,
          seasonTag: form.seasonTag,
          region: form.region,
          countries: form.countries,
          featuredDestination: form.featuredDestination,
          peakMonths: form.peakMonths,
          peakWindowLabel: form.peakWindowLabel,
          bestBookingWindow: form.bestBookingWindow,
          tagline: form.tagline,
          overview: form.overview,
          coverImageUrl: form.coverImageUrl,
          coverImageAlt: form.coverImageAlt,
          plannerSeedNotes: form.plannerSeedNotes,
          plannerSuggestedDays: form.plannerSuggestedDays,
          bookingTimeline: form.bookingTimeline,
          neighborhoods: form.neighborhoods,
          logisticsPlaybook: form.logisticsPlaybook,
          budgetTiers: form.budgetTiers,
          highlights,
          faqs: form.faqs,
          status: targetStatus,
        },
        isNewHub
      );

      onNotifySuccess(
        targetStatus === 'published'
          ? `Published seasonal hub "${saved.seasonTag}" to /seasons/${saved.slug}`
          : `Saved draft "${saved.seasonTag}".`
      );
      await loadHubs();
      setEditorMode('list');
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed to save seasonal hub.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (hub: SeasonalHub) => {
    const nextStatus: BlogStatus = hub.status === 'published' ? 'draft' : 'published';
    try {
      await saveSeasonalHub(
        {
          ...hub,
          status: nextStatus,
        },
        false
      );
      onNotifySuccess(
        nextStatus === 'published'
          ? `Published "${hub.seasonTag}" publicly.`
          : `Moved "${hub.seasonTag}" back to draft.`
      );
      await loadHubs();
    } catch (err: any) {
      onNotifyError(err?.message || 'Could not update seasonal hub status.');
    }
  };

  const handleDelete = async (slug: string) => {
    try {
      await deleteSeasonalHub(slug);
      setConfirmDeleteSlug(null);
      onNotifySuccess(`Deleted seasonal hub "${slug}".`);
      await loadHubs();
    } catch (err: any) {
      onNotifyError(err?.message || 'Could not delete seasonal hub.');
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    try {
      const count = await seedStarterSeasonalHubs();
      onNotifySuccess(
        count > 0
          ? `Imported ${count} global seasonal hubs (including Detty December, Sakura, Songkran & European Christmas Markets).`
          : 'All 9 starter seasonal hubs are already imported in Firestore.'
      );
      await loadHubs();
    } catch (err: any) {
      onNotifyError(err?.message || 'Failed importing starter seasonal hubs.');
    } finally {
      setSeeding(false);
    }
  };

  if (editorMode === 'edit') {
    return (
      <div className="space-y-6">
        {/* Top Editor Action Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setEditorMode('list')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Seasonal Hubs</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {!isNewHub && form.slug && (
              <Link
                href={`/seasons/${form.slug}`}
                target="_blank"
                className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Public Page</span>
              </Link>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Publishing...' : 'Publish Hub'}</span>
            </button>
          </div>
        </div>

        {/* Core Fields */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-950">Season Identity &amp; Cultural Overview</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Season Tag *
                  </label>
                  <input
                    type="text"
                    value={form.seasonTag}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        seasonTag: val,
                        slug: isNewHub && !prev.slugTouched ? slugifyTitle(val || prev.title) : prev.slug,
                      }));
                    }}
                    placeholder="Detty December"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Region *
                  </label>
                  <select
                    value={form.region}
                    onChange={(e) => setForm((prev) => ({ ...prev, region: e.target.value as SeasonRegion }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {SEASON_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hub Headline Title *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: val,
                      slug: isNewHub && !prev.slugTouched && !prev.seasonTag ? slugifyTitle(val) : prev.slug,
                    }));
                  }}
                  placeholder="Detty December in Lagos & Accra: Diaspora Homecoming, Music & Beach Guide"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Countries *
                  </label>
                  <input
                    type="text"
                    value={form.countries}
                    onChange={(e) => setForm((prev) => ({ ...prev, countries: e.target.value }))}
                    placeholder="Nigeria & Ghana"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Planner Featured Destination *
                  </label>
                  <input
                    type="text"
                    value={form.featuredDestination}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, featuredDestination: e.target.value }))
                    }
                    placeholder="Lagos, Nigeria"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Tagline Summary *
                </label>
                <textarea
                  rows={2}
                  value={form.tagline}
                  onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                  placeholder="1-2 sentence hook explaining the seasonal wave and traveler appeal."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Cultural Overview Guide *
                </label>
                <textarea
                  rows={5}
                  value={form.overview}
                  onChange={(e) => setForm((prev) => ({ ...prev, overview: e.target.value }))}
                  placeholder="Detailed guide explaining the origins, geographic focus, and why advance seasonal planning matters."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Signature Highlights (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.highlightsText}
                  onChange={(e) => setForm((prev) => ({ ...prev, highlightsText: e.target.value }))}
                  placeholder={'Flytime Fest & Afrobeats concerts\nVictoria Island rooftop brunches'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Booking Timeline Editor */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">Booking Window &amp; Price Timeline</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      bookingTimeline: [
                        ...prev.bookingTimeline,
                        { phase: '', timing: '', advice: '' },
                      ].slice(0, 6),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Phase</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.bookingTimeline.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.timing}
                        onChange={(e) => {
                          const next = [...form.bookingTimeline];
                          next[idx] = { ...next[idx], timing: e.target.value };
                          setForm((prev) => ({ ...prev, bookingTimeline: next }));
                        }}
                        placeholder="Window (e.g., June – August)"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.phase}
                          onChange={(e) => {
                            const next = [...form.bookingTimeline];
                            next[idx] = { ...next[idx], phase: e.target.value };
                            setForm((prev) => ({ ...prev, bookingTimeline: next }));
                          }}
                          placeholder="Price indicator (e.g., Lowest Baseline)"
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                        />
                        {form.bookingTimeline.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                bookingTimeline: prev.bookingTimeline.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove phase"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.advice}
                      onChange={(e) => {
                        const next = [...form.bookingTimeline];
                        next[idx] = { ...next[idx], advice: e.target.value };
                        setForm((prev) => ({ ...prev, bookingTimeline: next }));
                      }}
                      placeholder="Recommended actions during this booking window..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Neighborhoods Editor */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">Recommended Neighborhoods</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      neighborhoods: [
                        ...prev.neighborhoods,
                        { name: '', city: '', vibe: '', bestFor: '', nightlyTierEstimate: '' },
                      ].slice(0, 10),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Neighborhood</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.neighborhoods.map((hood, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hood.name}
                        onChange={(e) => {
                          const next = [...form.neighborhoods];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setForm((prev) => ({ ...prev, neighborhoods: next }));
                        }}
                        placeholder="Neighborhood (e.g., Victoria Island)"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      <input
                        type="text"
                        value={hood.city}
                        onChange={(e) => {
                          const next = [...form.neighborhoods];
                          next[idx] = { ...next[idx], city: e.target.value };
                          setForm((prev) => ({ ...prev, neighborhoods: next }));
                        }}
                        placeholder="City (e.g., Lagos)"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={hood.nightlyTierEstimate}
                          onChange={(e) => {
                            const next = [...form.neighborhoods];
                            next[idx] = { ...next[idx], nightlyTierEstimate: e.target.value };
                            setForm((prev) => ({ ...prev, neighborhoods: next }));
                          }}
                          placeholder="Nightly estimate (e.g., $160 – $380)"
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                        />
                        {form.neighborhoods.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                neighborhoods: prev.neighborhoods.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove neighborhood"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={hood.vibe}
                      onChange={(e) => {
                        const next = [...form.neighborhoods];
                        next[idx] = { ...next[idx], vibe: e.target.value };
                        setForm((prev) => ({ ...prev, neighborhoods: next }));
                      }}
                      placeholder="Atmosphere & nearby venues..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                    />
                    <input
                      type="text"
                      value={hood.bestFor}
                      onChange={(e) => {
                        const next = [...form.neighborhoods];
                        next[idx] = { ...next[idx], bestFor: e.target.value };
                        setForm((prev) => ({ ...prev, neighborhoods: next }));
                      }}
                      placeholder="Best for (e.g., First-time December visitors)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Logistics Playbook & Budget Tiers */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">On-the-Ground Logistics Playbook</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      logisticsPlaybook: [...prev.logisticsPlaybook, { topic: '', detail: '' }].slice(0, 10),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tip</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.logisticsPlaybook.map((tip, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={tip.topic}
                        onChange={(e) => {
                          const next = [...form.logisticsPlaybook];
                          next[idx] = { ...next[idx], topic: e.target.value };
                          setForm((prev) => ({ ...prev, logisticsPlaybook: next }));
                        }}
                        placeholder="Topic (e.g., Airport Transfers & eSIM)"
                        className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      {form.logisticsPlaybook.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              logisticsPlaybook: prev.logisticsPlaybook.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove logistics tip"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={tip.detail}
                      onChange={(e) => {
                        const next = [...form.logisticsPlaybook];
                        next[idx] = { ...next[idx], detail: e.target.value };
                        setForm((prev) => ({ ...prev, logisticsPlaybook: next }));
                      }}
                      placeholder="Concrete local advice..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Budget Tiers */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">Estimated Seasonal Budget Tiers</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      budgetTiers: [
                        ...prev.budgetTiers,
                        { tier: '', nightlyStay: '', dailyFoodTransit: '', eventExtras: '' },
                      ].slice(0, 5),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tier</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.budgetTiers.map((row, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.tier}
                        onChange={(e) => {
                          const next = [...form.budgetTiers];
                          next[idx] = { ...next[idx], tier: e.target.value };
                          setForm((prev) => ({ ...prev, budgetTiers: next }));
                        }}
                        placeholder="Tier name (e.g., Midrange Classic)"
                        className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      {form.budgetTiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              budgetTiers: prev.budgetTiers.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove tier"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={row.nightlyStay}
                        onChange={(e) => {
                          const next = [...form.budgetTiers];
                          next[idx] = { ...next[idx], nightlyStay: e.target.value };
                          setForm((prev) => ({ ...prev, budgetTiers: next }));
                        }}
                        placeholder="Nightly stay range"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      <input
                        type="text"
                        value={row.dailyFoodTransit}
                        onChange={(e) => {
                          const next = [...form.budgetTiers];
                          next[idx] = { ...next[idx], dailyFoodTransit: e.target.value };
                          setForm((prev) => ({ ...prev, budgetTiers: next }));
                        }}
                        placeholder="Daily food & transit"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      <input
                        type="text"
                        value={row.eventExtras}
                        onChange={(e) => {
                          const next = [...form.budgetTiers];
                          next[idx] = { ...next[idx], eventExtras: e.target.value };
                          setForm((prev) => ({ ...prev, budgetTiers: next }));
                        }}
                        placeholder="Event/festival passes"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQs */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">Seasonal FAQs</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      faqs: [...prev.faqs, { question: '', answer: '' }].slice(0, 10),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.faqs.map((faq, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...form.faqs];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setForm((prev) => ({ ...prev, faqs: next }));
                        }}
                        placeholder="Traveler question..."
                        className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      />
                      {form.faqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              faqs: prev.faqs.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove FAQ"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...form.faqs];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setForm((prev) => ({ ...prev, faqs: next }));
                      }}
                      placeholder="Clear answer..."
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Settings Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-950">Calendar &amp; Planner Config</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  value={form.slug}
                  disabled={!isNewHub}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: slugifyTitle(e.target.value),
                      slugTouched: true,
                    }))
                  }
                  placeholder="detty-december-lagos-accra"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1 font-mono">/seasons/{form.slug || '...'}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Peak Months *
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {MONTH_OPTIONS.map((m) => {
                    const selected = form.peakMonths.includes(m.num);
                    return (
                      <button
                        key={m.num}
                        type="button"
                        onClick={() => togglePeakMonth(m.num)}
                        className={`py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition ${
                          selected
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peak Window Label *
                </label>
                <input
                  type="text"
                  value={form.peakWindowLabel}
                  onChange={(e) => setForm((prev) => ({ ...prev, peakWindowLabel: e.target.value }))}
                  placeholder="December 12 – January 4"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Best Booking Window *
                </label>
                <input
                  type="text"
                  value={form.bestBookingWindow}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, bestBookingWindow: e.target.value }))
                  }
                  placeholder="4–6 months ahead (June–August)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Suggested Trip Length (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={form.plannerSuggestedDays}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      plannerSuggestedDays: Math.min(14, Math.max(1, Number(e.target.value) || 6)),
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pre-Filled Planner Notes
                </label>
                <textarea
                  rows={3}
                  value={form.plannerSeedNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, plannerSeedNotes: e.target.value }))}
                  placeholder="Default prompt context injected when visitors click Plan This Season..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Cover Photo Selector */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-950">Cover Imagery</h2>

              <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <BlogCoverImage
                  src={form.coverImageUrl}
                  alt={form.coverImageAlt || form.title || 'Seasonal Hub Cover'}
                  title={form.seasonTag || form.title || 'Seasonal Travel Hub'}
                  category={form.region}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Editorial Cover Preset
                </label>
                <select
                  value={form.coverImageUrl}
                  onChange={(e) => {
                    const preset = EDITORIAL_COVER_PRESETS.find((p) => p.url === e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      coverImageUrl: e.target.value,
                      coverImageAlt: preset ? preset.defaultAlt : prev.coverImageAlt,
                    }));
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 bg-white"
                >
                  {EDITORIAL_COVER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or Custom HTTPS / Local Path
                </label>
                <input
                  type="text"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
                  placeholder="/images/seasons/detty-december-lagos.jpg"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Image Alt Text
                </label>
                <input
                  type="text"
                  value={form.coverImageAlt}
                  onChange={(e) => setForm((prev) => ({ ...prev, coverImageAlt: e.target.value }))}
                  placeholder="Descriptive alt text for accessibility and Google Images"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">Global Seasonal Travel Hubs</h2>
          <p className="text-xs text-slate-500">
            Manage cultural travel waves like Detty December, Sakura, Songkran, and European Christmas Markets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedStarters}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{seeding ? 'Importing...' : 'Import 9 Starter Hubs'}</span>
          </button>

          <button
            type="button"
            onClick={openNewHub}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Seasonal Hub</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          {(['all', 'published', 'draft'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {tab} (
              <span className="tabular-nums">
                {tab === 'all' ? stats.total : tab === 'published' ? stats.published : stats.drafts}
              </span>
              )
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search hubs, countries, tags..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading seasonal hubs...</div>
        ) : filteredHubs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-900">
              No seasonal hubs stored in Firestore yet
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Visitors currently see the built-in 9 starter seasonal hubs. Click &ldquo;Import 9 Starter Hubs&rdquo; to customize Detty December, Sakura, or add new cultural hubs directly from Admin.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Season Hub</th>
                  <th className="py-3 px-4 font-semibold">Region &amp; Countries</th>
                  <th className="py-3 px-4 font-semibold">Peak Window</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHubs.map((hub) => (
                  <tr key={hub.slug} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-950">{hub.seasonTag}</div>
                      <div className="text-[11px] text-slate-500 font-mono">/seasons/{hub.slug}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{hub.region}</div>
                      <div className="text-[11px] text-slate-500">{hub.countries}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{hub.peakWindowLabel}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        Months: {formatMonthsList(hub.peakMonths)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(hub)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition whitespace-nowrap ${
                          hub.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {hub.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {hub.status === 'published' && (
                          <Link
                            href={`/seasons/${hub.slug}`}
                            target="_blank"
                            title="Open live page"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditHub(hub)}
                          title="Edit seasonal hub"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteSlug === hub.slug ? (
                          <span className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(hub.slug)}
                              className="px-2 py-1 bg-red-600 text-white text-[11px] font-semibold rounded cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlug(null)}
                              className="px-2 py-1 bg-slate-100 text-slate-600 text-[11px] rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlug(hub.slug)}
                            title="Delete seasonal hub"
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

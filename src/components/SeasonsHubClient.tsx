'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Compass, Globe, Search } from 'lucide-react';
import { SeasonalHub, SeasonRegion } from '../types';
import {
  formatMonthsList,
  getSeasonProximityLabel,
  SEASON_REGIONS,
} from '../lib/seasonalSeed';
import BlogCoverImage from './BlogCoverImage';

interface SeasonsHubClientProps {
  hubs: SeasonalHub[];
}

export default function SeasonsHubClient({ hubs }: SeasonsHubClientProps) {
  const [selectedRegion, setSelectedRegion] = useState<'All' | SeasonRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: hubs.length };
    for (const r of SEASON_REGIONS) counts[r] = 0;
    for (const hub of hubs) {
      counts[hub.region] = (counts[hub.region] || 0) + 1;
    }
    return counts;
  }, [hubs]);

  const filteredHubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hubs.filter((hub) => {
      if (selectedRegion !== 'All' && hub.region !== selectedRegion) return false;
      if (!q) return true;
      return (
        hub.title.toLowerCase().includes(q) ||
        hub.seasonTag.toLowerCase().includes(q) ||
        hub.countries.toLowerCase().includes(q) ||
        hub.featuredDestination.toLowerCase().includes(q) ||
        hub.tagline.toLowerCase().includes(q) ||
        hub.neighborhoods.some((n) => n.name.toLowerCase().includes(q))
      );
    });
  }, [hubs, selectedRegion, searchQuery]);

  const featuredHub = filteredHubs[0] || null;
  const remainingHubs = featuredHub ? filteredHubs.slice(1) : [];

  const buildPlannerHref = (hub: SeasonalHub) =>
    `/?destination=${encodeURIComponent(hub.featuredDestination)}&season=${encodeURIComponent(
      hub.seasonTag
    )}&days=${hub.plannerSuggestedDays}`;

  return (
    <div className="space-y-10">
      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div
          role="tablist"
          aria-label="Filter seasonal hubs by region"
          className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start"
        >
          {(['All', ...SEASON_REGIONS] as const).map((region) => {
            const active = selectedRegion === region;
            const count = regionCounts[region] || 0;
            return (
              <button
                key={region}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedRegion(region)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-white/70'
                }`}
              >
                <span>{region === 'All' ? 'All Regions' : region}</span>
                <span className={`tabular-nums text-[11px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Detty December, Sakura, Lagos..."
            aria-label="Search seasonal travel hubs"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {filteredHubs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <Globe className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-lg font-display font-bold text-slate-950">No matching seasonal hubs</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Try switching regions or searching by country, city, or cultural event name.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedRegion('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-slate-950 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
          >
            Show All Seasons
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Lead Spotlight */}
          {featuredHub && (
            <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <Link
                href={`/seasons/${featuredHub.slug}`}
                className="lg:col-span-7 aspect-video lg:aspect-auto min-h-[280px] overflow-hidden bg-slate-100 block group"
              >
                <BlogCoverImage
                  src={featuredHub.coverImageUrl}
                  alt={featuredHub.coverImageAlt || featuredHub.title}
                  title={featuredHub.seasonTag}
                  category={`${featuredHub.region} · ${featuredHub.countries}`}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
              </Link>

              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-blue-700">{featuredHub.seasonTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredHub.region}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700">
                      {getSeasonProximityLabel(featuredHub.peakMonths)}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-950 leading-tight text-balance">
                    <Link href={`/seasons/${featuredHub.slug}`} className="hover:text-blue-700 transition-colors">
                      {featuredHub.title}
                    </Link>
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed">{featuredHub.tagline}</p>

                  <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Countries:</span>
                      <span className="font-semibold text-slate-900">{featuredHub.countries}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Peak Window:</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {featuredHub.peakWindowLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Book Flights &amp; Stays:</span>
                      <span className="font-semibold text-slate-900 text-right">
                        {featuredHub.bestBookingWindow}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Link
                    href={`/seasons/${featuredHub.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                  >
                    <span>Open Seasonal Playbook</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={buildPlannerHref(featuredHub)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Plan {featuredHub.plannerSuggestedDays}-Day Trip</span>
                  </Link>
                </div>
              </div>
            </article>
          )}

          {/* Global Grid */}
          {remainingHubs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {remainingHubs.map((hub) => (
                <article
                  key={hub.slug}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div>
                    <Link
                      href={`/seasons/${hub.slug}`}
                      className="aspect-video w-full overflow-hidden bg-slate-100 block group"
                    >
                      <BlogCoverImage
                        src={hub.coverImageUrl}
                        alt={hub.coverImageAlt || hub.title}
                        title={hub.seasonTag}
                        category={`${hub.region} · ${hub.countries}`}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    </Link>

                    <div className="p-5 space-y-2.5">
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-blue-700">{hub.region}</span>
                        <span aria-hidden="true">·</span>
                        <span>{hub.countries}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatMonthsList(hub.peakMonths)}</span>
                      </div>

                      <h3 className="text-lg font-display font-bold text-slate-950 leading-snug">
                        <Link href={`/seasons/${hub.slug}`} className="hover:text-blue-700 transition-colors">
                          {hub.title}
                        </Link>
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {hub.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{hub.peakWindowLabel}</span>
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/seasons/${hub.slug}`}
                        className="text-xs font-semibold text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <span>Explore Hub</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

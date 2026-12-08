"use client";

import React, { useState, useEffect } from 'react';
import { Compass, ExternalLink } from 'lucide-react';
import { generateTravelpayoutsLink, constructSubId } from '../lib/travelpayouts';
import { trackEvent } from '../lib/analytics';

interface TripadvisorEnrichmentProps {
  locationName: string;
  destinationName: string;
  session: string;
}

interface EnrichmentResult {
  verified?: boolean;
  rating?: number;
  reviewsCount?: number;
  url: string;
  photo?: string;
}

const enrichmentCache = new Map<string, EnrichmentResult>();

export default function TripadvisorEnrichment({
  locationName,
  destinationName,
  session
}: TripadvisorEnrichmentProps) {
  const cacheKey = `${locationName}::${destinationName}`;
  const [data, setData] = useState<EnrichmentResult | null>(() => enrichmentCache.get(cacheKey) || null);
  const [loading, setLoading] = useState(!enrichmentCache.has(cacheKey));

  useEffect(() => {
    const cached = enrichmentCache.get(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }

    let active = true;
    const fetchEnrichment = async () => {
      try {
        const query = `${locationName}, ${destinationName}`;
        const res = await fetch(`/api/enrich-location?query=${encodeURIComponent(query)}`);
        const json = await res.json();
        if (active && res.ok) {
          enrichmentCache.set(cacheKey, json);
          setData(json);
        }
      } catch (err) {
        console.warn("[Tripadvisor Enrichment] Failed to load ratings:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEnrichment();
    return () => {
      active = false;
    };
  }, [cacheKey, locationName, destinationName]);

  const renderBubbles = (rating: number) => {
    return (
      <div className="flex gap-0.5 items-center select-none" title={`Tripadvisor: ${rating}/5`}>
        {[...Array(5)].map((_, i) => {
          const bubbleVal = i + 1;
          const isFull = rating >= bubbleVal;
          const isHalf = !isFull && rating >= bubbleVal - 0.5;
          return (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full border border-emerald-600 inline-block ${
                isFull
                  ? 'bg-emerald-600'
                  : isHalf
                  ? 'bg-gradient-to-r from-emerald-600 via-emerald-600 to-transparent'
                  : 'bg-transparent'
              }`}
            />
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-slate-50 border border-slate-200/60 rounded-xl animate-pulse text-slate-400 select-none">
        <span className="w-4 h-4 rounded-full bg-slate-200" />
        <span className="w-16 h-3 bg-slate-200 rounded" />
      </div>
    );
  }

  const fallbackSearchUrl = `https://www.tripadvisor.com/Search?q=${encodeURIComponent(`${locationName}, ${destinationName}`)}`;
  const targetUrl = data?.url || fallbackSearchUrl;
  const subId = constructSubId(destinationName, 'tripadvisor', session);
  const trackedUrl = generateTravelpayoutsLink(targetUrl, subId);
  const hasVerifiedRating = Boolean(
    data?.verified && typeof data.rating === 'number' && typeof data.reviewsCount === 'number'
  );

  return (
    <a
      href={trackedUrl}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={(e) => {
        e.stopPropagation();
        trackEvent('outbound_booking_click', {
          partner_type: 'tripadvisor',
          item_label: locationName,
          destination: destinationName,
        });
      }}
      className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/60 hover:border-emerald-300 rounded-xl transition shadow-xs group select-none text-slate-800 font-sans"
      title="Search live reviews on Tripadvisor"
    >
      <div className="flex items-center gap-1.5 select-none">
        <span className="w-5 h-5 rounded-full bg-[#34e0a1] text-slate-950 flex items-center justify-center border border-slate-950/10">
          <Compass className="w-3 h-3 stroke-[2.5]" />
        </span>
        <span className="font-black text-slate-900 text-xs tracking-tight">
          Tripadvisor
        </span>
      </div>

      <div className="w-[1.5px] h-3.5 bg-emerald-200 self-center" />

      {hasVerifiedRating ? (
        <div className="flex items-center gap-1.5">
          {renderBubbles(data!.rating!)}
          <span className="text-slate-600 font-mono text-xs font-bold leading-none">
            {data!.rating!.toFixed(1)} ({data!.reviewsCount!.toLocaleString()})
          </span>
        </div>
      ) : (
        <span className="inline-flex items-center gap-1 text-emerald-900 font-semibold text-xs leading-none">
          <span>View Reviews</span>
          <ExternalLink className="w-3 h-3" />
        </span>
      )}
    </a>
  );
}

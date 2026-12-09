import { NextResponse } from 'next/server';
import { createFirestoreDocumentWithServerTimestamp } from '@/src/lib/firestoreRestServer';

const ALLOWED_EXACT_OR_SUBDOMAINS = [
  'booking.com',
  'tripadvisor.com',
  'viator.com',
  'yelp.com',
  'airalo.com',
  'aviasales.com',
  'welcomepickups.com',
  'discovercars.com',
] as const;

function isAllowedDestinationUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();

    for (const domain of ALLOWED_EXACT_OR_SUBDOMAINS) {
      if (host === domain || host.endsWith(`.${domain}`)) {
        return parsed;
      }
    }

    // Allow Google Flights only (exact /travel/flights path)
    if ((host === 'google.com' || host === 'www.google.com') && parsed.pathname.startsWith('/travel/flights')) {
      return parsed;
    }

    return null;
  } catch {
    return null;
  }
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dest = searchParams.get('dest');
  const subId = searchParams.get('subId');

  if (!dest) {
    return NextResponse.json({ error: 'Missing destination URL' }, { status: 400 });
  }

  // Strict domain allowlist validation to prevent open redirect abuse
  const parsedDest = isAllowedDestinationUrl(dest);
  if (!parsedDest) {
    return NextResponse.json({ error: 'Destination domain is not approved for redirect.' }, { status: 400 });
  }

  const safeDest = clampString(parsedDest.toString(), 1024);
  const safeSubId = clampString(subId || 'none', 128);
  const host = parsedDest.hostname.toLowerCase();

  // Parse SubID values: [marker].[destination]_[travel_type]_[session]
  let destinationCity = 'unknown';
  let travelType = 'unknown';
  let session = 'unknown';

  if (subId) {
    const trackingPart = subId.includes('.') ? subId.split('.').slice(1).join('.') : subId;
    const parts = trackingPart.split('_');
    if (parts.length >= 3) {
      destinationCity = clampString(parts[0] || 'unknown', 64);
      travelType = clampString(parts[1] || 'unknown', 32);
      session = clampString(parts.slice(2).join('_') || 'unknown', 64);
    } else {
      destinationCity = clampString(parts[0] || 'unknown', 64);
      travelType = clampString(parts[1] || 'unknown', 32);
    }
  }

  // Determine partner brand from validated host
  let brand = 'External';
  if (host === 'google.com' || host === 'www.google.com') brand = 'Google Flights';
  else if (host === 'booking.com' || host.endsWith('.booking.com')) brand = 'Booking.com';
  else if (host === 'viator.com' || host.endsWith('.viator.com')) brand = 'Viator';
  else if (host === 'yelp.com' || host.endsWith('.yelp.com')) brand = 'Yelp';
  else if (host === 'tripadvisor.com' || host.endsWith('.tripadvisor.com')) brand = 'Tripadvisor';
  else if (host === 'airalo.com' || host.endsWith('.airalo.com')) brand = 'Airalo';
  else if (host === 'aviasales.com' || host.endsWith('.aviasales.com')) brand = 'Aviasales';
  else if (host === 'welcomepickups.com' || host.endsWith('.welcomepickups.com')) brand = 'Welcome Pickups';
  else if (host === 'discovercars.com' || host.endsWith('.discovercars.com')) brand = 'DiscoverCars';

  // Record click event without fabricated payout estimates (payout remains 0 until reconciled via partner stats)
  try {
    void createFirestoreDocumentWithServerTimestamp(
      'affiliate_clicks',
      {
        dest: { stringValue: safeDest },
        subId: { stringValue: safeSubId },
        destinationCity: { stringValue: destinationCity },
        travelType: { stringValue: travelType },
        session: { stringValue: session },
        payout: { integerValue: '0' },
        brand: { stringValue: brand },
      },
      'clk'
    );
  } catch (err) {
    console.error('[Affiliate Tracker] Failed to initiate click logging:', err);
  }

  // Parse Travelpayouts marker and SubID parameters
  let tpMarker = process.env.NEXT_PUBLIC_TRAVELPAYOUTS_MARKER || '534729';
  let tpSubId = '';
  if (subId) {
    const dotIndex = subId.indexOf('.');
    if (dotIndex !== -1) {
      tpMarker = clampString(subId.substring(0, dotIndex), 32);
      tpSubId = clampString(subId.substring(dotIndex + 1), 96);
    } else {
      tpMarker = clampString(subId, 32);
    }
  }

  // Only wrap with tp.media/r when an active, approved campaign ID is configured via env.
  // Never hardcode unverified program IDs (avoids "promo not found" / "marker is not subscribed").
  let programId = '';
  if ((host === 'tripadvisor.com' || host.endsWith('.tripadvisor.com')) && process.env.TRAVELPAYOUTS_TRIPADVISOR_PROGRAM_ID) {
    programId = clampString(process.env.TRAVELPAYOUTS_TRIPADVISOR_PROGRAM_ID, 16);
  } else if ((host === 'booking.com' || host.endsWith('.booking.com')) && process.env.TRAVELPAYOUTS_BOOKING_PROGRAM_ID) {
    programId = clampString(process.env.TRAVELPAYOUTS_BOOKING_PROGRAM_ID, 16);
  } else if ((host === 'viator.com' || host.endsWith('.viator.com')) && process.env.TRAVELPAYOUTS_VIATOR_PROGRAM_ID) {
    programId = clampString(process.env.TRAVELPAYOUTS_VIATOR_PROGRAM_ID, 16);
  } else if ((host === 'airalo.com' || host.endsWith('.airalo.com')) && process.env.TRAVELPAYOUTS_AIRALO_PROGRAM_ID) {
    programId = clampString(process.env.TRAVELPAYOUTS_AIRALO_PROGRAM_ID, 16);
  } else if ((host === 'aviasales.com' || host.endsWith('.aviasales.com')) && process.env.TRAVELPAYOUTS_AVIASALES_PROGRAM_ID) {
    programId = clampString(process.env.TRAVELPAYOUTS_AVIASALES_PROGRAM_ID, 16);
  }

  let finalRedirectUrl = safeDest;
  if (programId) {
    const tpParams = new URLSearchParams({
      marker: tpMarker,
      p: programId,
      u: safeDest,
    });
    if (tpSubId) {
      tpParams.set('subid', tpSubId);
    }
    const candidateTpUrl = `https://tp.media/r?${tpParams.toString()}`;
    const isCampaignActive = await checkTravelpayoutsCampaignActive(tpMarker, programId, candidateTpUrl);
    if (isCampaignActive) {
      finalRedirectUrl = candidateTpUrl;
    }
  }

  return NextResponse.redirect(finalRedirectUrl, 302);
}

const campaignHealthCache = new Map<string, { ok: boolean; expiresAt: number }>();

async function checkTravelpayoutsCampaignActive(
  marker: string,
  programId: string,
  candidateUrl: string
): Promise<boolean> {
  const cacheKey = `${marker}:${programId}`;
  const cached = campaignHealthCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ok;
  }

  try {
    const probe = await fetch(candidateUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(2000),
    });
    const ok = probe.status >= 300 && probe.status < 400;
    campaignHealthCache.set(cacheKey, {
      ok,
      expiresAt: Date.now() + (ok ? 60 * 60 * 1000 : 10 * 60 * 1000),
    });
    return ok;
  } catch {
    return false;
  }
}

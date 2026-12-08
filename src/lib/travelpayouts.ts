/**
 * Travelpayouts Affiliate Integration Library
 */

export function isValidIata(code?: string): code is string {
  return Boolean(code && /^[A-Z]{3}$/.test(code.trim().toUpperCase()));
}

/**
 * Optionally fetches cached flight pricing from Travelpayouts Aviasales Data API
 * when TRAVELPAYOUTS_API_TOKEN is configured in server environment variables.
 * Fails gracefully to empty arrays when unconfigured or on error (never fabricates quotes).
 */
export async function fetchLivePricing(params: {
  origin?: string;
  destination: string;
  originIata?: string;
  destinationIata?: string;
  startDate?: string;
  endDate?: string;
  travelersCount?: number;
}): Promise<{
  flights: { price: number; provider: string; departureAt?: string; currency: string }[];
  accommodations: { hotelName: string; pricePerNight: number; url: string }[];
}> {
  const token = process.env.TRAVELPAYOUTS_API_TOKEN;
  if (!token || !isValidIata(params.originIata) || !isValidIata(params.destinationIata)) {
    return { flights: [], accommodations: [] };
  }

  try {
    const query = new URLSearchParams({
      origin: params.originIata.trim().toUpperCase(),
      destination: params.destinationIata.trim().toUpperCase(),
      currency: 'usd',
      sorting: 'price',
      direct: 'false',
      limit: '3',
    });
    if (params.startDate && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)) {
      query.set('departure_at', params.startDate);
    }
    if (params.endDate && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate)) {
      query.set('return_at', params.endDate);
    }

    const res = await fetch(
      `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${query.toString()}`,
      {
        headers: {
          'X-Access-Token': token,
        },
        signal: AbortSignal.timeout(3500),
      }
    );

    if (!res.ok) {
      return { flights: [], accommodations: [] };
    }

    const json = await res.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    const flights = rows
      .filter((row: any) => typeof row?.price === 'number' && row.price > 0)
      .slice(0, 3)
      .map((row: any) => ({
        price: Math.round(row.price),
        provider: typeof row.airline === 'string' && row.airline ? row.airline : 'Aviasales Partner',
        departureAt: typeof row.departure_at === 'string' ? row.departure_at : undefined,
        currency: 'USD',
      }));

    return { flights, accommodations: [] };
  } catch (err) {
    console.warn('[Travelpayouts] Cached flight pricing lookup skipped:', err);
    return { flights: [], accommodations: [] };
  }
}

export function buildBookingHotelUrl(params: {
  query: string;
  checkin?: string;
  checkout?: string;
  adults?: number;
  children?: number;
}): string {
  const url = new URL('https://www.booking.com/searchresults.html');
  url.searchParams.set('ss', params.query);
  if (params.checkin && /^\d{4}-\d{2}-\d{2}$/.test(params.checkin)) {
    url.searchParams.set('checkin', params.checkin);
  }
  if (params.checkout && /^\d{4}-\d{2}-\d{2}$/.test(params.checkout)) {
    url.searchParams.set('checkout', params.checkout);
  }
  if (typeof params.adults === 'number' && params.adults > 0) {
    url.searchParams.set('group_adults', String(Math.min(12, Math.max(1, params.adults))));
  }
  if (typeof params.children === 'number' && params.children >= 0) {
    url.searchParams.set('group_children', String(Math.min(8, Math.max(0, params.children))));
  }
  url.searchParams.set('no_rooms', '1');
  return url.toString();
}

export function buildFlightSearchUrl(params: {
  origin: string;
  destination: string;
  originIata?: string;
  destinationIata?: string;
  departDate?: string;
  returnDate?: string;
  adults?: number;
  children?: number;
  cabinClass?: 'economy' | 'business';
  stops?: 'all' | 'direct';
}): string {
  const url = new URL('https://flights.booking.com/flights/');
  const originVal = isValidIata(params.originIata)
    ? params.originIata.toUpperCase()
    : params.origin;
  const destVal = isValidIata(params.destinationIata)
    ? params.destinationIata.toUpperCase()
    : params.destination;

  url.searchParams.set('origin', originVal);
  url.searchParams.set('destination', destVal);
  if (params.departDate && /^\d{4}-\d{2}-\d{2}$/.test(params.departDate)) {
    url.searchParams.set('depart', params.departDate);
  }
  if (params.returnDate && /^\d{4}-\d{2}-\d{2}$/.test(params.returnDate)) {
    url.searchParams.set('return', params.returnDate);
  }
  if (typeof params.adults === 'number' && params.adults > 0) {
    url.searchParams.set('adults', String(Math.min(9, Math.max(1, params.adults))));
  }
  if (typeof params.children === 'number' && params.children > 0) {
    url.searchParams.set('children', String(Math.min(8, params.children)));
  }
  if (params.cabinClass) {
    url.searchParams.set('cabinClass', params.cabinClass === 'business' ? 'BUSINESS' : 'ECONOMY');
  }
  if (params.stops === 'direct') {
    url.searchParams.set('stops', '0');
  }
  return url.toString();
}

export function buildViatorSearchUrl(query: string): string {
  return `https://www.viator.com/searchResults/all?text=${encodeURIComponent(query)}`;
}

export function buildTripadvisorSearchUrl(query: string): string {
  return `https://www.tripadvisor.com/Search?q=${encodeURIComponent(query)}`;
}

export function buildAirportTransferUrl(destination: string): string {
  const url = new URL('https://www.booking.com/taxi/index.html');
  url.searchParams.set('pickup', destination);
  return url.toString();
}

export function buildCarRentalUrl(destination: string, checkin?: string, checkout?: string): string {
  const url = new URL('https://www.booking.com/cars/index.html');
  url.searchParams.set('location', destination);
  if (checkin && /^\d{4}-\d{2}-\d{2}$/.test(checkin)) {
    url.searchParams.set('puDate', checkin);
  }
  if (checkout && /^\d{4}-\d{2}-\d{2}$/.test(checkout)) {
    url.searchParams.set('doDate', checkout);
  }
  return url.toString();
}

export function buildEsimUrl(country: string): string {
  return `https://www.airalo.com/search?q=${encodeURIComponent(country)}`;
}

/**
 * Dynamically generates a trackable Travelpayouts affiliate URL.
 * 
 * @param destinationUrl The base public URL of the recommended hotel, flight, or partner service.
 * @param subId A dynamic SubID string.
 */
export function generateTravelpayoutsLink(destinationUrl: string, subId: string): string {
  const marker = process.env.NEXT_PUBLIC_TRAVELPAYOUTS_MARKER || '534729';
  const shmarker = subId ? `${marker}.${subId}` : marker;

  const params = new URLSearchParams({
    dest: destinationUrl,
    subId: shmarker,
  });

  return `/api/redirect?${params.toString()}`;
}

/**
 * Formats the SubID based on destination, travel type, and user/session.
 * Format: [destination]_[travel_type]_[user_id_or_session]
 */
export function constructSubId(
  destination: string,
  travelType: string,
  userIdOrSession: string
): string {
  const cleanDestination = destination
    .split(',')[0]
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '');

  const cleanTravelType = travelType
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '');

  const cleanUserSession = userIdOrSession
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '');

  return `${cleanDestination}_${cleanTravelType}_${cleanUserSession}`;
}

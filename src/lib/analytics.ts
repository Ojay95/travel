'use client';

// [CONFIRM: Provide real GA4 Measurement ID via NEXT_PUBLIC_GA4_MEASUREMENT_ID (e.g. G-XXXXXXXXXX)]
export const GA4_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-XXXXXXXXXX';

export const ANALYTICS_CONSENT_KEY = 'aventtur_analytics_consent';

export type ConsentStatus = 'granted' | 'denied' | null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function isRealGa4Id(id: string): boolean {
  return Boolean(id && id !== 'G-XXXXXXXXXX' && /^G-[A-Z0-9]+$/i.test(id.trim()));
}

export function getAnalyticsConsent(): ConsentStatus {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (val === 'granted' || val === 'denied') return val;
    return null;
  } catch {
    return null;
  }
}

export function loadGa4Script(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (getAnalyticsConsent() !== 'granted') return;
  if (!isRealGa4Id(GA4_MEASUREMENT_ID)) return;

  const existing = document.getElementById('aventtur-ga4-script');
  if (existing) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA4_MEASUREMENT_ID, {
    anonymize_ip: true,
  });

  const script = document.createElement('script');
  script.id = 'aventtur-ga4-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

export function setAnalyticsConsent(status: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, status);
  } catch {
    // ignore storage quota errors
  }
  if (status === 'granted') {
    loadGa4Script();
  }
  window.dispatchEvent(new CustomEvent('aventtur:consent-updated', { detail: status }));
}

export type TrackedEventName =
  | 'generate_trip_click'
  | 'sign_in_click'
  | 'sign_up'
  | 'itinerary_generated'
  | 'itinerary_saved'
  | 'itinerary_emailed'
  | 'outbound_booking_click'
  | 'seasonal_hub_plan_click';

export function trackEvent(
  eventName: TrackedEventName,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return;
  if (getAnalyticsConsent() !== 'granted') return;
  if (!isRealGa4Id(GA4_MEASUREMENT_ID)) return;

  loadGa4Script();
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params || {});
  }
}

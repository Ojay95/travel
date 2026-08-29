import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

// 1. Limiter for find-destinations (Gemini vector queries)
// 5 requests per 60 seconds per IP
export const findDestinationsLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit:find-destinations",
});

// 2. Limiter for generate-itinerary (Gemini schedule generation)
// 3 requests per 60 seconds per IP
export const generateItineraryLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit:generate-itinerary",
});

// 3. Limiter for remix-day (Gemini day-by-day remix revisions)
// 5 requests per 60 seconds per IP
export const remixDayLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit:remix-day",
});

// 4. Limiter for enrich-location (TripAdvisor details queries)
// 30 requests per 60 seconds per IP
export const enrichLocationLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit:enrich-location",
});

// In-memory rate limiter mock replacing Upstash Ratelimit
interface LimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

function createInMemoryLimiter(limitCount: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    limit: async (identifier: string): Promise<LimitResult> => {
      const now = Date.now();
      const entry = hits.get(identifier);
      if (!entry || now >= entry.resetAt) {
        const resetAt = now + windowMs;
        hits.set(identifier, { count: 1, resetAt });
        return {
          success: true,
          limit: limitCount,
          remaining: limitCount - 1,
          reset: resetAt,
        };
      }

      if (entry.count >= limitCount) {
        return {
          success: false,
          limit: limitCount,
          remaining: 0,
          reset: entry.resetAt,
        };
      }

      entry.count += 1;
      return {
        success: true,
        limit: limitCount,
        remaining: limitCount - entry.count,
        reset: entry.resetAt,
      };
    },
  };
}

// 1. Limiter for find-destinations (5 requests per 60 seconds per IP)
export const findDestinationsLimiter = createInMemoryLimiter(5, 60_000);

// 2. Limiter for generate-itinerary (3 requests per 60 seconds per IP)
export const generateItineraryLimiter = createInMemoryLimiter(3, 60_000);

// 3. Limiter for remix-day (5 requests per 60 seconds per IP)
export const remixDayLimiter = createInMemoryLimiter(5, 60_000);

// 4. Limiter for enrich-location (30 requests per 60 seconds per IP)
export const enrichLocationLimiter = createInMemoryLimiter(30, 60_000);

// 5. Limiter for blog draft AI helper (8 requests per 60 seconds per IP)
export const blogDraftLimiter = createInMemoryLimiter(8, 60_000);

// 6. Limiter for live visa-check queries (12 requests per 60 seconds per IP)
export const visaCheckLimiter = createInMemoryLimiter(12, 60_000);

// 7. Limiter for branded itinerary email sending (6 requests per 60 seconds per IP)
export const sendItineraryEmailLimiter = createInMemoryLimiter(6, 60_000);


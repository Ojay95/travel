import { NextRequest, NextResponse } from "next/server";
import { enrichLocationLimiter } from "@/src/lib/ratelimit";

export async function GET(req: NextRequest) {
  try {
    // Rate Limiting Check (Resilient Bypass on Connection/Config Failures)
    try {
      const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
      if (process.env.UPSTASH_REDIS_REST_URL) {
        const limitResult = await enrichLocationLimiter.limit(ip);
        if (!limitResult.success) {
          return NextResponse.json(
            { error: "Too many requests. Please wait before enriching location details." },
            {
              status: 429,
              headers: {
                "X-RateLimit-Limit": limitResult.limit.toString(),
                "X-RateLimit-Remaining": limitResult.remaining.toString(),
                "X-RateLimit-Reset": limitResult.reset.toString(),
              },
            }
          );
        }
      }
    } catch (ratelimitError) {
      console.warn("[Rate Limit] enrich-location rate limiting check bypassed:", ratelimitError);
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("query");

    if (!query || !query.trim()) {
      return NextResponse.json({ error: "Missing query parameter." }, { status: 400 });
    }

    const trimmedQuery = query.trim().slice(0, 160);
    const fallbackSearchUrl = `https://www.tripadvisor.com/Search?q=${encodeURIComponent(trimmedQuery)}`;

    const responseHeaders = new Headers();
    responseHeaders.set("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=43200");

    const apiKey = process.env.TRIPADVISOR_API_KEY;
    if (apiKey) {
      try {
        const searchRes = await fetch(
          `https://api.content.tripadvisor.com/api/v1/location/search?key=${apiKey}&searchQuery=${encodeURIComponent(trimmedQuery)}&language=en`,
          { headers: { accept: "application/json" } }
        );
        const searchData = await searchRes.json();

        if (searchData.data && searchData.data.length > 0) {
          const locationId = searchData.data[0].location_id;

          const detailsRes = await fetch(
            `https://api.content.tripadvisor.com/api/v1/location/${locationId}/details?key=${apiKey}&language=en&currency=USD`,
            { headers: { accept: "application/json" } }
          );
          const detailsData = await detailsRes.json();

          let photoUrl = "";
          try {
            const photosRes = await fetch(
              `https://api.content.tripadvisor.com/api/v1/location/${locationId}/photos?key=${apiKey}&language=en`,
              { headers: { accept: "application/json" } }
            );
            const photosData = await photosRes.json();
            if (photosData.data && photosData.data.length > 0) {
              const sizes = photosData.data[0].images;
              photoUrl = sizes.large?.url || sizes.medium?.url || sizes.original?.url || "";
            }
          } catch (photoError) {
            console.warn("[TripAdvisor API] Photo fetch failed:", photoError);
          }

          const parsedRating = parseFloat(detailsData.rating);
          const parsedReviews = parseInt(detailsData.num_reviews, 10);

          if (!Number.isNaN(parsedRating) && !Number.isNaN(parsedReviews)) {
            return NextResponse.json(
              {
                verified: true,
                rating: parsedRating,
                reviewsCount: parsedReviews,
                url: detailsData.web_url || fallbackSearchUrl,
                photo: photoUrl || undefined,
              },
              { headers: responseHeaders }
            );
          }
        }
      } catch (apiError) {
        console.error("[TripAdvisor API] Live API call failed:", apiError);
      }
    }

    // No TripAdvisor API key or no live match: return honest unverified search link with zero synthetic ratings
    return NextResponse.json(
      {
        verified: false,
        url: fallbackSearchUrl,
      },
      { headers: responseHeaders }
    );
  } catch (globalError: any) {
    console.error("[TripAdvisor API] Global enrichment handler failed:", globalError);
    return NextResponse.json({ error: globalError.message || "Enrichment failed." }, { status: 500 });
  }
}

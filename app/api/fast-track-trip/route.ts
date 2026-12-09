import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateContentWithFallback, parseGeminiError } from "@/src/lib/gemini";
import { fetchLivePricing, isValidIata } from "@/src/lib/travelpayouts";
import { generateItineraryLimiter } from "@/src/lib/ratelimit";
import { recordPlannerTelemetry } from "@/src/lib/plannerTelemetry";
import { buildVisaPromptContext } from "@/src/lib/visaData";

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let telemetryMeta: {
    destination?: string;
    origin?: string;
    budgetCategory?: string;
    companions?: string;
    durationDays?: number;
  } = {};

  try {
    try {
      const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
      if (process.env.UPSTASH_REDIS_REST_URL) {
        const limitResult = await generateItineraryLimiter.limit(ip);
        if (!limitResult.success) {
          recordPlannerTelemetry({
            action: "generate_itinerary",
            status: "rate_limited",
            destination: "Rate Limited",
            latencyMs: Date.now() - startedAt,
          });
          return NextResponse.json(
            { error: "Too many requests. Please wait before generating another itinerary." },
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
      console.warn("[Rate Limit] fast-track-trip rate limiting bypassed:", ratelimitError);
    }

    const inputs = await req.json();
    const {
      origin,
      duration = 5,
      startDate,
      endDate,
      companions = "Solo",
      adults = 1,
      children = 0,
      interests = [],
      budgetCategory = "Midrange",
      targetBudget,
      additionalDetails = "",
      specificDestination,
      passportCountry,
      residenceCountry,
      heldVisas,
      visaPreference,
    } = inputs;

    const visaContext = buildVisaPromptContext({
      passportCountry,
      residenceCountry,
      heldVisas: Array.isArray(heldVisas) ? heldVisas : [],
      visaPreference,
    });

    if (!specificDestination || !String(specificDestination).trim()) {
      return NextResponse.json({ error: "Specific destination is required for fast-track planning." }, { status: 400 });
    }

    const cityQuery = String(specificDestination).trim();
    telemetryMeta = {
      destination: cityQuery,
      origin,
      budgetCategory,
      companions,
      durationDays: duration,
    };

    const partyDesc =
      typeof adults === "number" && adults > 0
        ? `${companions} (${adults} adult${adults === 1 ? "" : "s"}${
            typeof children === "number" && children > 0
              ? `, ${children} child${children === 1 ? "" : "ren"}`
              : ""
          })`
        : companions;
    const dateRangeDesc =
      startDate && endDate
        ? `${startDate} to ${endDate}`
        : startDate
        ? `Starting ${startDate}`
        : "Flexible dates";
    const targetBudgetDesc =
      typeof targetBudget === "number" && targetBudget > 0
        ? `Target total trip budget: ~$${targetBudget} USD.`
        : "";

    const prompt = `Build a complete ${duration}-day trip package for "${cityQuery}" departing from "${origin || "Major Hub"}".
Traveler Profile:
- Dates: ${dateRangeDesc} (${duration} days)
- Travelers: ${partyDesc}
- Budget Tier: ${budgetCategory}. ${targetBudgetDesc}
- Interests: ${(interests || []).join(", ") || "Top highlights & food"}
- Notes: "${additionalDetails || "Balanced local immersion"}"
${visaContext ? `- Passport & Entry Profile: ${visaContext}` : ""}

Requirements:
1. Destination overview + accurate 3-letter uppercase IATA codes ("originIata" near ${origin || "origin"}, "destinationIata" for ${cityQuery}) + realistic roundtrip USD flight cost per person + 3 distinct real hotels ("budget", "mid", "luxury").${visaContext ? ' Include a concise 1-sentence "entryNote" covering the visa or zone-entry nuance for their passport/residence.' : ""}
2. Complete ${duration}-day itinerary:
   - Day 1 paced gently for arrival/check-in.${duration > 1 ? ` Day ${duration} paced cleanly near central transit for departure.` : ""}
   - Cluster each day's 3 activities (Morning, Afternoon, Evening) within 1-2 adjacent neighborhoods ("neighborhood").
   - Classify each activity "bookingCategory": "ticketed_tour" ONLY for museums, monuments, guided tours, boat trips, shows, or day trips; "free_walk" for open plazas, parks, beaches, markets, or scenic strolls.
   - 3 concise local food spots (Breakfast, Lunch, Dinner) near that day's neighborhood cluster.
   - Keep descriptions punchy (1-2 crisp sentences each) so the schedule is clear and scannable.`;

    const responseText = await generateContentWithFallback(
      prompt,
      "You are an expert travel planner. Return valid JSON matching the requested schema with concise, punchy descriptions, accurate IATA codes, and realistic USD pricing.",
      {
        type: Type.OBJECT,
        properties: {
          destination: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              country: { type: Type.STRING },
              originIata: { type: Type.STRING },
              destinationIata: { type: Type.STRING },
              matchScore: { type: Type.INTEGER },
              tagline: { type: Type.STRING },
              description: { type: Type.STRING },
              whyItFits: { type: Type.STRING },
              bestSeason: { type: Type.STRING },
              localVibe: { type: Type.STRING },
              entryNote: { type: Type.STRING },
              estimatedFlightCost: {
                type: Type.OBJECT,
                properties: {
                  minPrice: { type: Type.INTEGER },
                  maxPrice: { type: Type.INTEGER },
                  advice: { type: Type.STRING },
                },
                required: ["minPrice", "maxPrice", "advice"],
              },
              recommendedHotels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    tier: { type: Type.STRING },
                    costPerNight: { type: Type.INTEGER },
                    description: { type: Type.STRING },
                    highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["name", "tier", "costPerNight", "description", "highlights"],
                },
              },
            },
            required: [
              "id", "name", "country", "originIata", "destinationIata", "matchScore", "tagline",
              "description", "whyItFits", "bestSeason", "localVibe", "estimatedFlightCost", "recommendedHotels",
            ],
          },
          itinerary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayNumber: { type: Type.INTEGER },
                theme: { type: Type.STRING },
                activities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      time: { type: Type.STRING },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      estimatedCost: { type: Type.INTEGER },
                      locationName: { type: Type.STRING },
                      neighborhood: { type: Type.STRING },
                      bookingCategory: { type: Type.STRING },
                    },
                    required: ["time", "title", "description", "estimatedCost", "locationName", "neighborhood", "bookingCategory"],
                  },
                },
                recommendedFood: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      mealType: { type: Type.STRING },
                      dishName: { type: Type.STRING },
                      specialtyDetails: { type: Type.STRING },
                      avgCost: { type: Type.INTEGER },
                      venueRecommendation: { type: Type.STRING },
                    },
                    required: ["mealType", "dishName", "specialtyDetails", "avgCost", "venueRecommendation"],
                  },
                },
                localTip: { type: Type.STRING },
              },
              required: ["dayNumber", "theme", "activities", "recommendedFood", "localTip"],
            },
          },
        },
        required: ["destination", "itinerary"],
      }
    );

    const parsed = JSON.parse(responseText.trim());
    const dest = parsed.destination || {};
    const originIata = isValidIata(dest.originIata) ? dest.originIata.toUpperCase() : undefined;
    const destinationIata = isValidIata(dest.destinationIata) ? dest.destinationIata.toUpperCase() : undefined;

    let liveFlightBaseline = undefined;
    if (originIata && destinationIata && process.env.TRAVELPAYOUTS_API_TOKEN) {
      const pricing = await fetchLivePricing({
        origin,
        destination: dest.name,
        originIata,
        destinationIata,
        startDate,
        endDate,
      });
      if (pricing.flights.length > 0) {
        liveFlightBaseline = {
          price: pricing.flights[0].price,
          airline: pricing.flights[0].provider,
          currency: pricing.flights[0].currency,
          source: "Aviasales cached fares",
          departureAt: pricing.flights[0].departureAt,
        };
      }
    }

    const normalizedDestination = {
      ...dest,
      originIata,
      destinationIata,
      ...(liveFlightBaseline ? { liveFlightBaseline } : {}),
    };

    recordPlannerTelemetry({
      action: "generate_itinerary",
      status: "success",
      destination: [normalizedDestination.name, normalizedDestination.country].filter(Boolean).join(", ") || cityQuery,
      origin,
      budgetCategory,
      companions,
      durationDays: duration,
      latencyMs: Date.now() - startedAt,
    });

    return NextResponse.json({
      destination: normalizedDestination,
      itinerary: parsed.itinerary || [],
    });
  } catch (error: any) {
    console.error("Error in /api/fast-track-trip:", error);
    recordPlannerTelemetry({
      action: "generate_itinerary",
      status: "error",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: parseGeminiError(error) }, { status: 500 });
  }
}

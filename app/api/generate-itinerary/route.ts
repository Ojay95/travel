import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateContentWithFallback, parseGeminiError } from "@/src/lib/gemini";
import { fetchLivePricing } from "@/src/lib/travelpayouts";
import { generateItineraryLimiter } from "@/src/lib/ratelimit";
import { recordPlannerTelemetry } from "@/src/lib/plannerTelemetry";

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
    // Rate Limiting Check (Resilient Bypass on Connection/Config Failures)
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
      console.warn("[Rate Limit] generate-itinerary rate limiting check bypassed:", ratelimitError);
    }

    const { destination, userInputs, selectedHotel } = await req.json();

    if (!destination || !userInputs) {
      return NextResponse.json({ error: "Missing destination or traveler inputs to generate itinerary." }, { status: 400 });
    }

    telemetryMeta = {
      destination: [destination.name, destination.country].filter(Boolean).join(", ") || "Unknown Destination",
      origin: userInputs.origin,
      budgetCategory: userInputs.budgetCategory,
      companions: userInputs.companions,
      durationDays: userInputs.duration || 5,
    };

    // Optional cached pricing lookup when TRAVELPAYOUTS_API_TOKEN is set
    try {
      await fetchLivePricing({
        origin: userInputs.origin,
        destination: destination.name,
        originIata: destination.originIata,
        destinationIata: destination.destinationIata,
        startDate: userInputs.startDate,
        endDate: userInputs.endDate,
        travelersCount: (userInputs.adults || 1) + (userInputs.children || 0),
      });
    } catch (pricingError) {
      console.warn("[Travelpayouts] Live pricing lookup skipped:", pricingError);
    }

    const duration = userInputs.duration || 5;
    const partyDesc =
      typeof userInputs.adults === "number" && userInputs.adults > 0
        ? `${userInputs.companions} (${userInputs.adults} adult${userInputs.adults === 1 ? "" : "s"}${
            typeof userInputs.children === "number" && userInputs.children > 0
              ? `, ${userInputs.children} child${userInputs.children === 1 ? "" : "ren"}`
              : ""
          })`
        : userInputs.companions;
    const dateRangeDesc =
      userInputs.startDate && userInputs.endDate
        ? `${userInputs.startDate} to ${userInputs.endDate}`
        : userInputs.startDate
        ? `Starting ${userInputs.startDate}`
        : "Flexible dates";
    const targetBudgetDesc =
      typeof userInputs.targetBudget === "number" && userInputs.targetBudget > 0
        ? `Target total trip budget: ~$${userInputs.targetBudget} USD total.`
        : "";

    const prompt = `Generate a comprehensive, geographically logical ${duration}-day itinerary for a trip to ${destination.name}, ${destination.country}.
    Travel Details:
    - Travel Dates: ${dateRangeDesc}
    - Travelers: ${partyDesc}
    - Budget Level: ${userInputs.budgetCategory} (Staying at hotel: ${selectedHotel?.name || "Standard Hotel"} costing $${selectedHotel?.costPerNight || 120}/night). ${targetBudgetDesc}
    - Key Interests: ${(userInputs.interests || []).join(", ") || "Exploring everything"}
    - Specific vibe: "${userInputs.additionalDetails || "Excited to travel!"}"

    Geographic & Pacing Rules (CRITICAL):
    1. Arrival & Departure Pacing:
       - Day 1 must account for airport arrival, hotel check-in, and settling in (lighter Morning/early Afternoon, relaxing neighborhood walk & dinner).
       ${duration > 1 ? `- Day ${duration} (Final Day) must wrap up smoothly near central transit or the hotel so travelers can depart without rushing.` : ""}
    2. Neighborhood Clustering: Cluster all 3 activities on any given day within 1–2 adjacent walkable/transit-linked neighborhoods to avoid cross-city zig-zagging. Mention the district in "neighborhood".
    3. Accurate Booking Classification ("bookingCategory"):
       - Set "bookingCategory" to "ticketed_tour" ONLY for activities that realistically benefit from advance tickets, skip-the-line passes, or guided excursions (museums, major monuments, guided walking/food tours, boat trips, shows, day trips).
       - Set "bookingCategory" to "free_walk" for open plazas, free public parks, scenic neighborhoods, beaches, free markets, or self-guided strolls.
    4. For EACH day:
       - Unique theme.
       - 3 chronological activities (Morning, Afternoon, Evening) with realistic estimated USD cost per person (0 for free activities) and concise 1-2 sentence descriptions.
       - 3–4 local food recommendations (Breakfast, Lunch, Dinner, Snack) near that day's neighborhood cluster with concise 1-sentence descriptions.
       - One specific, concise "localTip" covering transit routes, timing, or local etiquette.`;

    const itineraryText = await generateContentWithFallback(
      prompt,
      "You are a top-tier travel advisor. Build realistic, geographically clustered daily itineraries with exact times, neighborhoods, booking categories, crisp 1-2 sentence descriptions, and costs in USD formatted in JSON.",
      {
        type: Type.ARRAY,
        description: `Array of daily itineraries, length ${duration}.`,
        items: {
          type: Type.OBJECT,
          properties: {
            dayNumber: { type: Type.INTEGER },
            theme: { type: Type.STRING, description: "A poetic or active theme for the day." },
            activities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING, description: "Must be 'Morning', 'Afternoon', or 'Evening'" },
                  title: { type: Type.STRING, description: "Name of the landmark or activity" },
                  description: { type: Type.STRING, description: "Immersive description of what they will see, do, or experience." },
                  estimatedCost: { type: Type.INTEGER, description: "Cost range average per person in USD (0 for free activities)" },
                  locationName: { type: Type.STRING, description: "Specific venue, square, or street descriptor" },
                  neighborhood: { type: Type.STRING, description: "Neighborhood or district name for clustering, e.g. 'Gion District'" },
                  bookingCategory: { type: Type.STRING, description: "Must be 'ticketed_tour' or 'free_walk'" }
                },
                required: ["time", "title", "description", "estimatedCost", "locationName", "neighborhood", "bookingCategory"]
              }
            },
            recommendedFood: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  mealType: { type: Type.STRING, description: "Must be 'Breakfast', 'Lunch', 'Dinner', or 'Snack'" },
                  dishName: { type: Type.STRING, description: "Local specialty dish name" },
                  specialtyDetails: { type: Type.STRING, description: "Description of ingredients and dining vibe." },
                  avgCost: { type: Type.INTEGER, description: "Typical cost per person in USD" },
                  venueRecommendation: { type: Type.STRING, description: "Recommended spot or street near that day's neighborhood" }
                },
                required: ["mealType", "dishName", "specialtyDetails", "avgCost", "venueRecommendation"]
              }
            },
            localTip: { type: Type.STRING, description: "Pro-tip about transportation, timing, or etiquette for this day." }
          },
          required: ["dayNumber", "theme", "activities", "recommendedFood", "localTip"]
        }
      }
    );

    const parsed = JSON.parse(itineraryText.trim());
    recordPlannerTelemetry({
      action: "generate_itinerary",
      status: "success",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/generate-itinerary:", error);
    recordPlannerTelemetry({
      action: "generate_itinerary",
      status: "error",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: parseGeminiError(error) }, { status: 500 });
  }
}

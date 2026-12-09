import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateContentWithFallback, parseGeminiError } from "@/src/lib/gemini";
import { findDestinationsLimiter } from "@/src/lib/ratelimit";
import { recordPlannerTelemetry } from "@/src/lib/plannerTelemetry";

import { fetchLivePricing, isValidIata } from "@/src/lib/travelpayouts";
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
    // Rate Limiting Check (Resilient Bypass on Connection/Config Failures)
    try {
      const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
      if (process.env.UPSTASH_REDIS_REST_URL) {
        const limitResult = await findDestinationsLimiter.limit(ip);
        if (!limitResult.success) {
          recordPlannerTelemetry({
            action: "find_destinations",
            status: "rate_limited",
            destination: "Rate Limited",
            latencyMs: Date.now() - startedAt,
          });
          return NextResponse.json(
            { error: "Too many requests. Please wait before searching for destinations." },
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
      console.warn("[Rate Limit] find-destinations rate limiting check bypassed:", ratelimitError);
    }

    const {
      origin,
      duration,
      startDate,
      endDate,
      companions,
      adults,
      children,
      interests,
      budgetCategory,
      targetBudget,
      additionalDetails,
      specificDestination,
      passportCountry,
      residenceCountry,
      heldVisas,
      visaPreference,
    } = await req.json();

    const visaContext = buildVisaPromptContext({
      passportCountry,
      residenceCountry,
      heldVisas: Array.isArray(heldVisas) ? heldVisas : [],
      visaPreference,
    });

    const hasSpecificDest = typeof specificDestination === "string" && specificDestination.trim().length > 0;
    const partySummary =
      typeof adults === "number" && adults > 0
        ? `${companions || "Custom"} (${adults} adult${adults === 1 ? "" : "s"}${
            typeof children === "number" && children > 0
              ? `, ${children} child${children === 1 ? "" : "ren"}`
              : ""
          })`
        : companions || "Solo";
    const dateWindow =
      startDate && endDate
        ? `${startDate} to ${endDate} (${duration || 5} days)`
        : startDate
        ? `Departing ${startDate} (${duration || 5} days)`
        : `Flexible dates (${duration || 5} days)`;
    const budgetContext =
      typeof targetBudget === "number" && targetBudget > 0
        ? `${budgetCategory || "Midrange"} (Target total trip budget: ~$${targetBudget} USD)`
        : budgetCategory || "Midrange";

    telemetryMeta = {
      destination: hasSpecificDest ? specificDestination.trim() : "AI Discovery",
      origin,
      budgetCategory,
      companions,
      durationDays: duration,
    };

    // 1. Build prompt based on whether they specified a city
    let prompt = "";

    if (hasSpecificDest) {
      prompt = `Analyze the traveler's profile and recommend EXACTLY 1 destination matching this specific city or region: "${specificDestination.trim()}".
      
      Traveler Profile:
      - Departure/Origin Location: ${origin || "Not specified"}
      - Travel Window & Duration: ${dateWindow}
      - Travelers: ${partySummary}
      - Vibe & Interests: ${interests && interests.length > 0 ? interests.join(", ") : "general explore"}
      - Budget Level: ${budgetContext}
      - Specific Desires or Description: "${additionalDetails || "No further details"}"
      ${visaContext ? `- Passport & Entry Profile: ${visaContext}` : ""}
      
      Instructions:
      1. Calculate an integer matchScore (75-100) based on how well it fits.
      2. Provide accurate 3-letter uppercase IATA airport codes: "originIata" (nearest major hub to ${origin || "origin"}) and "destinationIata" (main airport for ${specificDestination.trim()}).
      3. Write a custom, personalized whyItFits explaining why this destination fits their dates/seasonality, party composition, interests, and duration.
      ${visaContext ? '4. Include a concise 1-sentence "entryNote" summarizing the visa/entry expectation for this passport/residence profile (mentioning any city-zone exception like Sharm El Sheikh vs Cairo or residency unlock if relevant).' : ""}
      5. For the flight estimates (per person roundtrip USD) and 3 recommended hotels (budget, mid, and luxury), provide realistic real-world data and pricing tuned to their travel window (${dateWindow}) and budget (${budgetContext}).
      6. Ensure the return JSON schema is followed exactly. Return an array containing exactly 1 item.`;
    } else {
      prompt = `Analyze the traveler's profile and recommend EXACTLY 3 diverse, high-quality vacation destinations from around the world that best fit their preferences.
      
      Traveler Profile:
      - Departure/Origin Location: ${origin || "Not specified"}
      - Travel Window & Duration: ${dateWindow}
      - Travelers: ${partySummary}
      - Vibe & Interests: ${interests && interests.length > 0 ? interests.join(", ") : "general explore"}
      - Budget Level: ${budgetContext}
      - Specific Desires or Description: "${additionalDetails || "No further details"}"
      ${visaContext ? `- Passport & Entry Profile: ${visaContext}` : ""}
      
      Instructions:
      1. Recommend exactly 3 different matching destinations from anywhere in the world that shine during ${dateWindow} and fit ${budgetContext}. Do not repeat recommendations.${visaPreference === "visa_friendly" ? " Prioritize destinations that are visa-free, Visa on Arrival, quick e-Visa, or city-zone exempt for their passport and held visas." : ""}
      2. For each recommendation, calculate an integer matchScore (75-100) based on how well it fits.
      3. Provide accurate 3-letter uppercase IATA airport codes: "originIata" (nearest major hub to ${origin || "origin"}) and "destinationIata" (primary international airport for that destination).
      4. Write a custom, personalized whyItFits explaining why this destination fits their specific travel window, companions, interests, and budget.
      ${visaContext ? '5. Include a concise 1-sentence "entryNote" summarizing visa status, residency unlock, or city-zone nuance for their passport.' : ""}
      6. Provide realistic roundtrip flight cost estimates per person in USD and 3 distinct real hotels (budget, mid, and luxury) for each destination.
      7. Ensure the return JSON schema is followed exactly. Return an array containing exactly 3 items.`;
    }

    const destinationsText = await generateContentWithFallback(
      prompt,
      "You are an elite, globe-trotting personal travel concierge. Provide accurate, inspiring, and realistic travel recommendations with valid IATA airport codes and estimated prices in JSON format.",
      {
        type: Type.ARRAY,
        description: "List of recommended destinations.",
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING, description: "Kebab-case short identifier, e.g. 'bali-indonesia'" },
            name: { type: Type.STRING, description: "City or specific region name, e.g. 'Kyoto'" },
            country: { type: Type.STRING, description: "Country name, e.g. 'Japan'" },
            originIata: { type: Type.STRING, description: "3-letter uppercase IATA airport code nearest departure origin, e.g. 'ORD'" },
            destinationIata: { type: Type.STRING, description: "3-letter uppercase IATA airport code for destination, e.g. 'KIX'" },
            matchScore: { type: Type.INTEGER, description: "Match score out of 100 based on user request." },
            tagline: { type: Type.STRING, description: "A catchy 1-sentence tagline capturing the match reason." },
            description: { type: Type.STRING, description: "General summary of what this destination offers." },
            whyItFits: { type: Type.STRING, description: "Specific justification why this perfectly fits their dates, budget, interests, and companions." },
            bestSeason: { type: Type.STRING, description: "Best time of the year to visit for budget or weather (e.g. October to April)." },
            localVibe: { type: Type.STRING, description: "A descriptive phrase of the atmosphere." },
            entryNote: { type: Type.STRING, description: "Concise 1-sentence visa or entry summary when passport info is provided, otherwise empty string." },
            estimatedFlightCost: {
              type: Type.OBJECT,
              properties: {
                minPrice: { type: Type.INTEGER, description: "Minimum typical flight/transit price per person in USD" },
                maxPrice: { type: Type.INTEGER, description: "Maximum typical flight/transit price per person in USD" },
                advice: { type: Type.STRING, description: "Insider tip on finding cheapest flights for this route." }
              },
              required: ["minPrice", "maxPrice", "advice"]
            },
            recommendedHotels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "A realistic or real hotel name matching the vibe" },
                  tier: { type: Type.STRING, description: "Must be 'budget', 'mid', or 'luxury'" },
                  costPerNight: { type: Type.INTEGER, description: "Average USD price per night" },
                  description: { type: Type.STRING, description: "Short description highlighting why this is perfect" },
                  highlights: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "List of 2-3 key attributes"
                  }
                },
                required: ["name", "tier", "costPerNight", "description", "highlights"]
              }
            }
          },
          required: [
            "id", "name", "country", "originIata", "destinationIata", "matchScore", "tagline", "description",
            "whyItFits", "bestSeason", "localVibe", "estimatedFlightCost", "recommendedHotels"
          ]
        }
      }
    );

    const parsed = JSON.parse(destinationsText.trim());
    const normalized = Array.isArray(parsed)
      ? await Promise.all(
          parsed.map(async (dest: any) => {
            const originIata = isValidIata(dest?.originIata) ? dest.originIata.toUpperCase() : undefined;
            const destinationIata = isValidIata(dest?.destinationIata) ? dest.destinationIata.toUpperCase() : undefined;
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
            return {
              ...dest,
              originIata,
              destinationIata,
              ...(liveFlightBaseline ? { liveFlightBaseline } : {}),
            };
          })
        )
      : parsed;

    recordPlannerTelemetry({
      action: "find_destinations",
      status: "success",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json(normalized);
  } catch (error: any) {
    console.error("Error in /api/find-destinations:", error);
    recordPlannerTelemetry({
      action: "find_destinations",
      status: "error",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: parseGeminiError(error) }, { status: 500 });
  }
}

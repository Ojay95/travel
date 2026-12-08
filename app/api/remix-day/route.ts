import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateContentWithFallback, parseGeminiError } from "@/src/lib/gemini";
import { remixDayLimiter } from "@/src/lib/ratelimit";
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
        const limitResult = await remixDayLimiter.limit(ip);
        if (!limitResult.success) {
          recordPlannerTelemetry({
            action: "remix_day",
            status: "rate_limited",
            destination: "Rate Limited",
            latencyMs: Date.now() - startedAt,
          });
          return NextResponse.json(
            { error: "Too many requests. Please wait before remixing your itinerary." },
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
      console.warn("[Rate Limit] remix-day rate limiting check bypassed:", ratelimitError);
    }

    const { destinationName, dayNumber, currentDayData, remixPrompt, userInputs, slotTime } = await req.json();

    if (!destinationName || !dayNumber || !currentDayData || (!remixPrompt && !slotTime)) {
      return NextResponse.json({ error: "Missing required inputs for tweaking day itinerary." }, { status: 400 });
    }

    telemetryMeta = {
      destination: destinationName,
      origin: userInputs?.origin || "Existing Trip",
      budgetCategory: userInputs?.budgetCategory,
      companions: userInputs?.companions,
      durationDays: Number(dayNumber) || 1,
    };

    const isSlotSwap = slotTime === "Morning" || slotTime === "Afternoon" || slotTime === "Evening";

    const prompt = isSlotSwap
      ? `You are editing ONLY the "${slotTime}" activity slot on Day ${dayNumber} in ${destinationName}.
    Replacement instruction: "${remixPrompt || `Swap the ${slotTime} activity for an appealing, equally well-paced local alternative.`}"

    Current Day Schedule:
    ${JSON.stringify(currentDayData, null, 2)}

    Overall traveler style:
    - Companions: ${userInputs?.companions || "Solo"}
    - Budget category: ${userInputs?.budgetCategory || "Midrange"}

    Rules:
    1. Replace ONLY the "${slotTime}" activity with a fresh, distinct alternative (do not repeat the previous activity) that fits geographically near the rest of the day's neighborhood cluster.
    2. Keep all other time slots, recommendedFood items, dayNumber, and theme intact unless a tiny adjustment is needed for continuity.
    3. Include "neighborhood" and "bookingCategory" ('ticketed_tour' or 'free_walk') on every activity.`
      : `You are editing Day ${dayNumber} of an itinerary in ${destinationName}.
    The traveler wants to apply this modification: "${remixPrompt}"
    
    Current Day Schedule:
    ${JSON.stringify(currentDayData, null, 2)}
    
    Overall traveler style:
    - Companion: ${userInputs?.companions || "Solo"}
    - Budget category: ${userInputs?.budgetCategory || "Midrange"}

    Generate an updated itinerary for only this single Day ${dayNumber}, preserving geographic clustering, JSON schema, and setting "neighborhood" and "bookingCategory" ('ticketed_tour' or 'free_walk') on every activity.`;

    const dayText = await generateContentWithFallback(
      prompt,
      "You are a flexible, brilliant local travel coordinator. Revise only the single day schema to accommodate custom requests perfectly, returning valid JSON matching the Day schema.",
      {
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
                mealType: { type: Type.STRING },
                dishName: { type: Type.STRING },
                specialtyDetails: { type: Type.STRING },
                avgCost: { type: Type.INTEGER },
                venueRecommendation: { type: Type.STRING }
              },
              required: ["mealType", "dishName", "specialtyDetails", "avgCost", "venueRecommendation"]
            }
          },
          localTip: { type: Type.STRING }
        },
        required: ["dayNumber", "theme", "activities", "recommendedFood", "localTip"]
      }
    );

    const parsed = JSON.parse(dayText.trim());
    recordPlannerTelemetry({
      action: "remix_day",
      status: "success",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/remix-day:", error);
    recordPlannerTelemetry({
      action: "remix_day",
      status: "error",
      ...telemetryMeta,
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: parseGeminiError(error) }, { status: 500 });
  }
}

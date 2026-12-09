import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { generateGroundedVisaGuidance, parseGeminiError } from "@/src/lib/gemini";
import { visaCheckLimiter } from "@/src/lib/ratelimit";
import { findMatchingCuratedRule, inferHeldVisasFromResidence } from "@/src/lib/visaData";
import { VisaLookupResult, VisaStatusCategory } from "@/src/types";

const ALLOWED_STATUSES: VisaStatusCategory[] = [
  "visa_free",
  "zone_exception",
  "e_visa",
  "visa_on_arrival",
  "embassy_visa",
];

function normalizeStatus(raw: unknown): VisaStatusCategory {
  if (typeof raw === "string" && (ALLOWED_STATUSES as string[]).includes(raw)) {
    return raw as VisaStatusCategory;
  }
  return "embassy_visa";
}

function buildCuratedFallback(params: {
  passportCountry: string;
  residenceCountry: string;
  heldVisas: string[];
  origin: string;
  destination: string;
}): VisaLookupResult | null {
  const rule = findMatchingCuratedRule({
    passportCountry: params.passportCountry,
    heldVisas: params.heldVisas,
    destination: params.destination,
  });
  if (!rule) return null;

  return {
    passportCountry: params.passportCountry,
    residenceCountry: params.residenceCountry,
    heldVisas: params.heldVisas,
    origin: params.origin,
    destination: params.destination,
    status: rule.status,
    statusLabel: rule.statusLabel,
    headline: rule.headline,
    summary: rule.summary,
    maxStay: rule.maxStay,
    leadTime: rule.leadTime,
    estimatedFee: rule.estimatedFee,
    cityExceptions: rule.cityException ? [rule.cityException] : [],
    residencyUnlockNote:
      rule.residencyUnlockNote ||
      "Check whether holding a valid UK, US, Schengen, or Canadian visa/residence permit qualifies you for simplified e-Visa or visa-exempt entry.",
    transitWarning:
      rule.transitWarning ||
      "Verify transit visa rules at any layover airports (especially London Heathrow/Gatwick, US hubs, or Schengen hubs if switching airlines).",
    steps: [
      {
        step: 1,
        title: "Verify passport validity & route rules",
        detail: `Confirm your ${params.passportCountry} passport has 6+ months validity beyond return and verify direct vs. connecting airport rules (Timatic).`,
      },
      {
        step: 2,
        title: "Prepare supporting documents",
        detail: rule.documentsChecklist.slice(0, 3).join("; ") || "Confirmed flights, hotel vouchers, and proof of funds.",
      },
      {
        step: 3,
        title:
          rule.status === "visa_free" || rule.status === "zone_exception"
            ? "Confirm arrival stamp eligibility"
            : "Submit official visa / e-Visa application",
        detail:
          rule.officialPortalUrl
            ? `Use the official ${rule.officialPortalLabel || "government"} portal (${rule.officialPortalUrl}) ${rule.leadTime}.`
            : `Complete submission ${rule.leadTime}.`,
      },
    ],
    documentsChecklist: rule.documentsChecklist,
    officialLinks: rule.officialPortalUrl
      ? [
          {
            title: rule.officialPortalLabel || "Official Government Portal",
            uri: rule.officialPortalUrl,
          },
        ]
      : [],
    groundingSources: [],
    groundedWithSearch: false,
    lastChecked: new Date().toISOString().slice(0, 10),
    disclaimer:
      "Informational baseline summary. Entry policies change frequently—confirm with the destination embassy and IATA Timatic / your operating airline before booking.",
  };
}

export async function POST(req: NextRequest) {
  try {
    try {
      const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
      const limitResult = await visaCheckLimiter.limit(ip);
      if (!limitResult.success) {
        return NextResponse.json(
          { error: "Too many visa check requests. Please wait a minute and try again." },
          { status: 429 }
        );
      }
    } catch (rlError) {
      console.warn("[Rate Limit] visa-check check bypassed:", rlError);
    }

    const body = await req.json();
    const passportCountry = String(body?.passportCountry || "").trim();
    const residenceCountry = String(body?.residenceCountry || "Same as passport").trim();
    const origin = String(body?.origin || "").trim();
    const destination = String(body?.destination || "").trim();
    const rawHeldVisas: string[] = Array.isArray(body?.heldVisas)
      ? body.heldVisas.map((v: unknown) => String(v).trim()).filter(Boolean)
      : [];

    if (!passportCountry || !destination) {
      return NextResponse.json(
        { error: "Both passport country and destination city/country are required." },
        { status: 400 }
      );
    }

    const inferredVisas = inferHeldVisasFromResidence(residenceCountry);
    const heldVisas = Array.from(new Set([...rawHeldVisas, ...inferredVisas]));

    const curatedAnchor = findMatchingCuratedRule({
      passportCountry,
      heldVisas,
      destination,
    });

    const anchorNote = curatedAnchor
      ? `\nCurated Reference Baseline (verify & expand with live search):\n- Matched Rule: ${curatedAnchor.statusLabel} (${curatedAnchor.maxStay})\n- Summary: ${curatedAnchor.summary}\n- City Exception: ${curatedAnchor.cityException ? `${curatedAnchor.cityException.zone}: ${curatedAnchor.cityException.ruleSummary} (${curatedAnchor.cityException.comparisonNote})` : "None noted in baseline"}\n- Residency Unlock: ${curatedAnchor.residencyUnlockNote || "None"}\n- Official URL: ${curatedAnchor.officialPortalUrl || "N/A"}`
      : "";

    const prompt = `Analyze current entry and visa requirements for this exact trip scenario:
- Passport Nationality: ${passportCountry}
- Country of Legal Residence: ${residenceCountry}
- Departure City / Origin: ${origin || residenceCountry}
- Active Valid Visas / Residence Permits Held: ${heldVisas.length > 0 ? heldVisas.join(", ") : "None specified"}
- Target Destination: ${destination}
${anchorNote}

CRITICAL RESEARCH CHECKS:
1. Check whether the specific CITY or TOURIST ZONE (for example: Sharm El Sheikh / Dahab / South Sinai "Sinai Only" stamp vs Cairo/Giza/Luxor mainland Egypt; Jeju Island vs mainland South Korea; Hainan vs mainland China; Free Zone islands) has a special visa-free/arrival rule that differs from the rest of that country!
2. Check whether holding ${heldVisas.length > 0 ? heldVisas.join(", ") : `residence in ${residenceCountry}`} unlocks visa-free entry, online e-Visa, or Visa on Arrival (e.g., Mexico, Turkey, Morocco, Qatar, Dubai, Japan eVISA for UK/US/CA residents, Schengen local filing in London/US).
3. Explain clearly how arriving from "${origin || residenceCountry}" affects boarding/airline security checks and airside/landside transit visa traps (e.g., UK Direct Airside Transit Visa, US C-1 transit, or transiting via Cairo CAI before Sharm SSH).
4. Provide practical step-by-step application instructions, realistic lead time (weeks ahead), estimated official fees, required documents checklist, and authentic official government portal URLs (only real government/embassy domains, never fabricated URLs).`;

    try {
      const { jsonText, sources, groundedWithSearch } = await generateGroundedVisaGuidance({
        prompt,
        systemInstruction:
          "You are an international travel entry & border policy analyst. Be strictly accurate, transparent about edge cases, distinguish city/resort zone stamps from mainland visas (such as Sharm El Sheikh vs Cairo), and never overpromise airline boarding.",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: {
              type: Type.STRING,
              description:
                "Must be exactly one of: visa_free, zone_exception, e_visa, visa_on_arrival, embassy_visa",
            },
            statusLabel: {
              type: Type.STRING,
              description: "Short scannable status label, e.g. 'Sinai-Only Exemption (15 Days)' or 'Embassy Visa Required'",
            },
            headline: {
              type: Type.STRING,
              description: "1 crisp sentence summarizing whether they can enter and the main catch or unlock.",
            },
            summary: {
              type: Type.STRING,
              description: "2-3 concise sentences covering exact rule for this passport, residence/origin, and destination.",
            },
            maxStay: { type: Type.STRING, description: "Allowed stay duration, e.g. '14-15 days (South Sinai only)' or '30 days'" },
            leadTime: { type: Type.STRING, description: "Recommended lead time before trip, e.g. '4-6 weeks prior'" },
            estimatedFee: { type: Type.STRING, description: "Approximate visa fee in USD/local currency, e.g. 'Free' or '$25 USD'" },
            cityExceptions: {
              type: Type.ARRAY,
              description: "Highlight any city, island, or resort corridor differences vs mainland/capital (e.g. Sharm El Sheikh vs Cairo).",
              items: {
                type: Type.OBJECT,
                properties: {
                  zone: { type: Type.STRING },
                  ruleSummary: { type: Type.STRING },
                  comparisonNote: { type: Type.STRING },
                },
                required: ["zone", "ruleSummary", "comparisonNote"],
              },
            },
            residencyUnlockNote: {
              type: Type.STRING,
              description: "How their residence country or held visas (e.g. UK eVisa/US/Schengen visa) help or do not help here.",
            },
            transitWarning: {
              type: Type.STRING,
              description: "Important layover/airport transfer warning (e.g. avoid domestic Cairo connection on Sinai stamp, UK/US transit visas).",
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                },
                required: ["step", "title", "detail"],
              },
            },
            documentsChecklist: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            officialLinks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  uri: { type: Type.STRING },
                },
                required: ["title", "uri"],
              },
            },
          },
          required: [
            "status",
            "statusLabel",
            "headline",
            "summary",
            "maxStay",
            "leadTime",
            "estimatedFee",
            "cityExceptions",
            "residencyUnlockNote",
            "transitWarning",
            "steps",
            "documentsChecklist",
            "officialLinks",
          ],
        },
      });

      const parsed = JSON.parse(jsonText.trim());
      const officialLinksRaw = Array.isArray(parsed.officialLinks) ? parsed.officialLinks : [];
      const sanitizedOfficialLinks = officialLinksRaw.filter(
        (l: any) => typeof l?.uri === "string" && l.uri.startsWith("http")
      );

      if (
        curatedAnchor?.officialPortalUrl &&
        !sanitizedOfficialLinks.some((l: any) => l.uri === curatedAnchor.officialPortalUrl)
      ) {
        sanitizedOfficialLinks.unshift({
          title: curatedAnchor.officialPortalLabel || "Official Entry Portal",
          uri: curatedAnchor.officialPortalUrl,
        });
      }

      const result: VisaLookupResult = {
        passportCountry,
        residenceCountry,
        heldVisas,
        origin: origin || residenceCountry,
        destination,
        status: normalizeStatus(parsed.status),
        statusLabel: String(parsed.statusLabel || "Check Entry Rules"),
        headline: String(parsed.headline || ""),
        summary: String(parsed.summary || ""),
        maxStay: String(parsed.maxStay || "Varies"),
        leadTime: String(parsed.leadTime || "Verify 4+ weeks prior"),
        estimatedFee: String(parsed.estimatedFee || "Varies by mission"),
        cityExceptions: Array.isArray(parsed.cityExceptions) ? parsed.cityExceptions : [],
        residencyUnlockNote: String(parsed.residencyUnlockNote || ""),
        transitWarning: String(parsed.transitWarning || ""),
        steps: Array.isArray(parsed.steps) ? parsed.steps : [],
        documentsChecklist: Array.isArray(parsed.documentsChecklist) ? parsed.documentsChecklist : [],
        officialLinks: sanitizedOfficialLinks.slice(0, 5),
        groundingSources: sources.slice(0, 6),
        groundedWithSearch,
        lastChecked: new Date().toISOString().slice(0, 10),
        disclaimer:
          "Entry rules, airport charter exceptions, and airline boarding checks (IATA Timatic) can change without notice. Confirm with the destination embassy and your airline before purchasing non-refundable tickets.",
      };

      return NextResponse.json(result);
    } catch (aiError: any) {
      console.warn("[/api/visa-check] AI check failed, testing curated fallback:", aiError?.message || aiError);
      const fallback = buildCuratedFallback({
        passportCountry,
        residenceCountry,
        heldVisas,
        origin: origin || residenceCountry,
        destination,
      });
      if (fallback) {
        return NextResponse.json(fallback);
      }
      return NextResponse.json({ error: parseGeminiError(aiError) }, { status: 500 });
    }
  } catch (error: any) {
    console.error("Error in /api/visa-check:", error);
    return NextResponse.json({ error: parseGeminiError(error) }, { status: 500 });
  }
}

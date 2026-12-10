import { GoogleGenAI, ThinkingLevel } from "@google/genai";

let geminiClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured or is the default placeholder. Please add your Gemini API key in Settings > Secrets.");
  }
  if (!geminiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return geminiClient;
}

export function parseGeminiError(error: any): string {
  const errorMsg = error?.message || "";
  const errorStr = typeof error === 'object' ? JSON.stringify(error) : String(error);
  const fullContent = `${errorMsg} ${errorStr}`;

  if (fullContent.includes("reported as leaked") || fullContent.includes("leaked")) {
    return "YOUR_API_KEY_LEAKED: The currently configured Gemini API key has been flagged as leaked on a public repository/website and disabled by Google. To fix this, please open 'Settings' (top-right gear icon) -> 'Secrets' panel in your AI Studio workstation, update GEMINI_API_KEY with a fresh, active key from Google AI Studio console, and refresh the app.";
  }
  if (fullContent.includes("API_KEY_INVALID") || fullContent.includes("API key not valid") || fullContent.includes("API key is invalid")) {
    return "INVALID_API_KEY: The configured Gemini API key is invalid or incorrect. Please open 'Settings' (top-right gear icon) -> 'Secrets' panel in AI Studio to verify GEMINI_API_KEY is copied correctly.";
  }
  return error.message || "An unknown concierge travel planning error occurred.";
}

const FAST_MODEL_CANDIDATES: { model: string; thinkingLevel: ThinkingLevel }[] = [
  { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL },
  { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
];

export async function generateContentWithFallback(
  prompt: string,
  systemInstruction?: string,
  responseSchema?: any
): Promise<string> {
  const client = getGeminiClient();
  let lastError: any = null;

  for (const candidate of FAST_MODEL_CANDIDATES) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const startedAt = Date.now();
        const response = await client.models.generateContent({
          model: candidate.model,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
            thinkingConfig: {
              thinkingLevel: candidate.thinkingLevel,
            },
          },
        });

        if (response.text) {
          console.log(`[Gemini] ${candidate.model} succeeded in ${Date.now() - startedAt}ms`);
          return response.text;
        }
        throw new Error("No text response from Gemini model");
      } catch (err: any) {
        lastError = err;
        const errStr = String(err?.message || err);
        console.warn(`[Gemini] ${candidate.model} attempt ${attempt}/${maxAttempts} failed:`, errStr);

        if (
          (errStr.includes("400") && !errStr.includes("503") && !errStr.includes("429")) ||
          errStr.includes("404") ||
          errStr.includes("not found")
        ) {
          break;
        }

        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }
    }
  }

  throw lastError || new Error("Failed to generate content block across standard Gemini model paths");
}

export interface GroundedSearchSource {
  title: string;
  uri: string;
}

export async function generateGroundedVisaGuidance(params: {
  prompt: string;
  systemInstruction: string;
  responseSchema: any;
}): Promise<{ jsonText: string; sources: GroundedSearchSource[]; groundedWithSearch: boolean }> {
  const client = getGeminiClient();
  const sources: GroundedSearchSource[] = [];
  let groundedNotes = "";
  let groundedWithSearch = false;

  // Step 1: Run Google Search grounding via Gemini 4 Hydrogen (free-tier general model)
  try {
    const startedAt = Date.now();
    const searchRes = await client.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: params.prompt,
      config: {
        systemInstruction: params.systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });

    if (searchRes.text) {
      groundedNotes = searchRes.text;
      groundedWithSearch = true;
    }

    const chunks = searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      const seen = new Set<string>();
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (typeof uri === "string" && uri.startsWith("http") && !seen.has(uri)) {
          seen.add(uri);
          sources.push({
            uri,
            title: typeof title === "string" && title.trim() ? title.trim() : new URL(uri).hostname,
          });
        }
      }
    }
    console.log(
      `[Gemini Search Grounding] gemini-4-hydrogen returned ${sources.length} sources in ${Date.now() - startedAt}ms`
    );
  } catch (err: any) {
    console.warn("[Gemini Search Grounding] Search step failed, falling back to structured guidance:", err?.message || err);
  }

  // Step 2: Convert grounded research (or direct prompt fallback) into strict JSON schema
  const extractionPrompt = groundedNotes
    ? `Structure the following verified visa research notes into the exact JSON schema requested. Preserve every city-zone exception (e.g. Sharm El Sheikh vs Cairo), residency/held-visa unlock detail, document requirement, realistic lead time, fee estimate, and official URLs accurately.\n\nResearch Notes:\n${groundedNotes}\n\nOriginal Request:\n${params.prompt}`
    : params.prompt;

  const jsonText = await generateContentWithFallback(
    extractionPrompt,
    `${params.systemInstruction} Output strictly valid JSON matching the schema.`,
    params.responseSchema
  );

  return {
    jsonText,
    sources,
    groundedWithSearch,
  };
}


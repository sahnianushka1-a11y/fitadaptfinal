import { GoogleGenAI } from "@google/genai";

const DEFAULT_TIMEOUT_MS = 25000;

async function fetchWithTimeout(url, options, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function extractJsonObject(rawText) {
  if (typeof rawText !== "string") {
    throw new Error("Provider returned non-text response.");
  }
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Could not parse valid JSON from provider response.");
  }
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured.");

  const ai = new GoogleGenAI({ apiKey });
  const candidates = [
    process.env.GEMINI_MODEL,
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ].filter(Boolean);
  const models = [...new Set(candidates)];

  let lastErr = null;
  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      if (!response.text) throw new Error("Empty Gemini response.");
      return { text: response.text, provider: "gemini", model };
    } catch (err) {
      lastErr = err;
      const status = err?.status || err?.code;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[AIOrchestrator] Gemini ${model} failed (${status ?? "err"}):`, msg.slice(0, 180));
      // On 404 (unsupported/deprecated model), try next fallback model; on 429/503, also move to next model/provider without retrying the same model
    }
  }
  throw lastErr ?? new Error("Gemini models unavailable.");
}

async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured.");

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const res = await fetchWithTimeout("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.6,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You are FITADAPT, an AI fitness coach. Return valid JSON only." },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }

  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI returned empty content.");
  return { text, provider: "openai", model };
}

async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not configured.");

  const candidates = [
    process.env.GROQ_MODEL,
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
  ].filter(Boolean);
  const models = [...new Set(candidates)];

  let lastErr = null;
  for (const model of models) {
    try {
      const res = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.6,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "You are FITADAPT, an AI fitness coach. Return valid JSON only." },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 140)}`);
      }

      const json = await res.json();
      const text = json?.choices?.[0]?.message?.content;
      if (!text) throw new Error("Groq returned empty content.");
      return { text, provider: "groq", model };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[AIOrchestrator] Groq ${model} failed:`, msg.slice(0, 180));
    }
  }

  throw lastErr ?? new Error("Groq models unavailable.");
}

export function getProviderStatus() {
  return {
    gemini: Boolean(process.env.GEMINI_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
    elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY),
  };
}

/**
 * Orchestrates Gemini -> OpenAI -> Groq with bounded failover.
 * Never logs API keys or raw secrets.
 */
export async function generateStructuredJson(prompt, validateFn) {
  const providers = [
    { name: "gemini", fn: callGemini, enabled: Boolean(process.env.GEMINI_API_KEY) },
    { name: "openai", fn: callOpenAI, enabled: Boolean(process.env.OPENAI_API_KEY) },
    { name: "groq", fn: callGroq, enabled: Boolean(process.env.GROQ_API_KEY) },
  ];

  const errors = [];

  for (const p of providers) {
    if (!p.enabled) {
      errors.push({ provider: p.name, reason: "API key not configured" });
      continue;
    }

    try {
      const result = await p.fn(prompt);
      const parsed = extractJsonObject(result.text);
      const validated = validateFn ? validateFn(parsed) : parsed;
      return {
        data: validated,
        source: result.provider,
        model: result.model,
        providerErrors: errors,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[AIOrchestrator] ${p.name} failed:`, msg);
      errors.push({ provider: p.name, reason: msg.slice(0, 160) });
    }
  }

  const err = new Error("All configured AI providers failed.");
  err.providerErrors = errors;
  throw err;
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export class GeminiError extends Error {
  constructor(public code: "sibuk" | "gagal" | "belum_siap") {
    super(code);
  }
}

const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-]{1,63}$/;

export async function askGeminiJson(options: {
  system: string;
  parts: Part[];
  schema: Record<string, unknown>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  const model = (process.env.GEMINI_MODEL ?? "").trim();
  if (!key || !MODEL_PATTERN.test(model)) throw new GeminiError("belum_siap");

  const send = (withSchema: boolean) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: options.system }] },
        contents: [{ role: "user", parts: options.parts }],
        generationConfig: {
          temperature: options.temperature ?? 0.4,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          ...(withSchema ? { responseJsonSchema: options.schema } : {}),
        },
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 45_000),
      cache: "no-store",
    });

  let response: Response;
  try {
    response = await send(true);
    if (response.status === 400) {
      const detail = await response.text().catch(() => "");
      if (/responseJsonSchema|Unknown name|Invalid JSON payload/i.test(detail)) {
        response = await send(false);
      } else {
        console.error("gemini_http", 400, detail.slice(0, 500));
        throw new GeminiError("gagal");
      }
    }
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    throw new GeminiError("sibuk");
  }

  if (response.status === 429 || response.status === 503) throw new GeminiError("sibuk");
  if (!response.ok) {
    console.error("gemini_http", response.status, (await response.text().catch(() => "")).slice(0, 500));
    throw new GeminiError("gagal");
  }

  const payload = (await response.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;

  const text = payload?.candidates?.[0]?.content?.parts
    ?.filter((p) => typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim();

  if (!text) throw new GeminiError("gagal");
  return parseLooseJson(text);
}

export function parseLooseJson(text: string): unknown {
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(stripped.slice(start, end + 1));
      } catch {
        throw new GeminiError("gagal");
      }
    }
    throw new GeminiError("gagal");
  }
}

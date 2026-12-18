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
  const main = (process.env.GEMINI_MODEL ?? "").trim();
  const backup = (process.env.GEMINI_FALLBACK_MODEL ?? "").trim();
  if (!key || !MODEL_PATTERN.test(main)) throw new GeminiError("belum_siap");
  if (!backup || !MODEL_PATTERN.test(backup) || backup === main) return askModel(main, key, options, true);
  try {
    return await askModel(main, key, options, false);
  } catch (e) {
    if (!(e instanceof GeminiError) || e.code !== "sibuk") throw e;
    return askModel(backup, key, options, false);
  }
}

async function askModel(
  model: string,
  key: string,
  options: { system: string; parts: Part[]; schema: Record<string, unknown>; temperature?: number; timeoutMs?: number },
  retry: boolean,
): Promise<unknown> {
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
      signal: AbortSignal.timeout(options.timeoutMs ?? 25_000),
      cache: "no-store",
    });

  const sendOnce = async (withSchema: boolean) => {
    let res = await send(withSchema);
    if (retry && (res.status === 503 || res.status === 500)) {
      await new Promise((r) => setTimeout(r, 1500));
      res = await send(withSchema);
    }
    return res;
  };

  let response: Response;
  try {
    response = await sendOnce(true);
    if (response.status === 400) {
      const detail = await response.text().catch(() => "");
      if (/responseJsonSchema|Unknown name|Invalid JSON payload/i.test(detail)) {
        response = await sendOnce(false);
      } else {
        console.error("gemini_http", 400, model, detail.slice(0, 500));
        throw new GeminiError("gagal");
      }
    }
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    const err = e as { name?: string; message?: string; cause?: { code?: string } };
    console.error("gemini_fetch", model, err?.name, err?.cause?.code ?? "", (err?.message ?? "").slice(0, 200));
    throw new GeminiError("sibuk");
  }

  if (!response.ok) {
    console.error("gemini_http", response.status, model, (await response.text().catch(() => "")).slice(0, 500));
    throw new GeminiError(response.status === 429 || response.status === 503 ? "sibuk" : "gagal");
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

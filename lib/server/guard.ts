import { createHash, timingSafeEqual } from "node:crypto";
import { RateLimiter } from "./rate-limit";

const perMinute = new RateLimiter(8, 60_000);
const perDay = new RateLimiter(150, 24 * 60 * 60_000);
const globalPerMinute = new RateLimiter(40, 60_000);
const wrongCode = new RateLimiter(5, 15 * 60_000, 30 * 60_000);

export type GuardFailure = { status: number; code: string; retryAfter?: number };

export function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function fail(failure: GuardFailure) {
  const headers: Record<string, string> = {};
  if (failure.retryAfter) headers["Retry-After"] = String(failure.retryAfter);
  return json({ error: failure.code }, failure.status, headers);
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (req.headers.get("x-real-ip") ?? "unknown").slice(0, 64);
}

function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function guardRequest(req: Request, maxBytes: number): GuardFailure | null {
  const expected = process.env.FAMILY_ACCESS_CODE ?? "";
  if (expected.length < 8 || !process.env.GEMINI_API_KEY) {
    return { status: 503, code: "belum_siap" };
  }

  if (!sameOrigin(req)) return { status: 403, code: "ditolak" };

  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    return { status: 415, code: "ditolak" };
  }

  const length = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBytes) {
    return { status: 413, code: "kebesaran" };
  }

  const ip = clientIp(req);

  const blocked = wrongCode.peekBlocked(ip);
  if (blocked > 0) return { status: 429, code: "kode_terkunci", retryAfter: blocked };

  const given = (req.headers.get("x-family-code") ?? "").slice(0, 128);
  if (!given || !timingSafeEqual(digest(given), digest(expected))) {
    const attempt = wrongCode.check(ip);
    if (!attempt.allowed) return { status: 429, code: "kode_terkunci", retryAfter: attempt.retryAfter };
    return { status: 401, code: "kode_salah" };
  }

  const g = globalPerMinute.check("all");
  if (!g.allowed) return { status: 429, code: "sibuk", retryAfter: g.retryAfter };
  const m = perMinute.check(ip);
  if (!m.allowed) return { status: 429, code: "sibuk", retryAfter: m.retryAfter };
  const d = perDay.check(ip);
  if (!d.allowed) return { status: 429, code: "sibuk", retryAfter: d.retryAfter };

  return null;
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  if (!req.body) throw new BodyError("kosong");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new BodyError("kebesaran");
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    throw new BodyError("ditolak");
  }
}

export class BodyError extends Error {
  constructor(public code: "kosong" | "kebesaran" | "ditolak") {
    super(code);
  }
}

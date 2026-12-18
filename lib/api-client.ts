import { getFamilyCode } from "./storage";
import type { ApiFailReason, IdentifyResult, Recipe, RecipeFilters } from "./types";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; reason: ApiFailReason };

export const FRIENDLY: Record<ApiFailReason, string> = {
  kode: "Kode keluarganya belum cocok. Coba cek lagi kodenya, ya.",
  sibuk: "Lagi ramai nih. Tunggu sebentar, lalu coba lagi ya.",
  koneksi: "Sinyal internetnya sepertinya lemah. Coba lagi sebentar lagi, ya.",
  kebesaran: "Fotonya terlalu besar. Coba foto ulang dari jarak sedikit lebih jauh, ya.",
  kosong: "Belum ada bahan yang bisa dibaca. Coba lagi, ya.",
  gagal: "Ada yang belum lancar. Coba sekali lagi, ya.",
};

function mapReason(status: number, code: string): ApiFailReason {
  if (code === "kode_salah" || code === "kode_terkunci" || status === 401) return "kode";
  if (code === "kebesaran" || status === 413) return "kebesaran";
  if (code === "kosong") return "kosong";
  if (code === "sibuk" || status === 429 || status === 503) return "sibuk";
  return "gagal";
}

async function post<T>(path: string, body: unknown, timeoutMs = 60_000): Promise<ApiResult<T>> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, reason: "koneksi" };
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-family-code": getFamilyCode() },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    return { ok: false, reason: "koneksi" };
  }
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) return { ok: false, reason: mapReason(response.status, String(data?.error ?? "")) };
  if (!data) return { ok: false, reason: "gagal" };
  return { ok: true, data: data as T };
}

export function checkFamilyCode() {
  return post<{ ok: boolean }>("/api/identify-ingredients", { check: true }, 15_000);
}

export function identifyFromImage(base64Jpeg: string) {
  return post<IdentifyResult>("/api/identify-ingredients", { image: base64Jpeg });
}

export function identifyFromText(transcript: string) {
  return post<IdentifyResult>("/api/identify-ingredients", { transcript });
}

export function identifyFromAudio(data: string, mimeType: string) {
  return post<IdentifyResult>("/api/identify-ingredients", { audio: { data, mimeType } });
}

export function generateRecipes(ingredients: string[], filters: RecipeFilters, excludeTitles: string[]) {
  return post<{ recipes: Recipe[] }>("/api/generate-recipes", { ingredients, filters, excludeTitles });
}

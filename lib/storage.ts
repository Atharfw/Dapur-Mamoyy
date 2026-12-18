import type { Recipe, RecipeFilters } from "./types";

const KEYS = {
  code: "dapur-mamoyy:kode",
  ingredients: "dapur-mamoyy:bahan",
  favorites: "dapur-mamoyy:favorit",
  recipes: "dapur-mamoyy:resep-terakhir",
  shownTitles: "dapur-mamoyy:judul-tampil",
  filters: "dapur-mamoyy:filter",
} as const;

const EVENT = "dapur-mamoyy:berubah";
const MAX_INGREDIENTS = 40;
const MAX_FAVORITES = 100;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith("dapur-mamoyy:")) callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

export function isRecipe(v: unknown): v is Recipe {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.title === "string" &&
    typeof r.durationMinutes === "number" &&
    (r.difficulty === "Mudah" || r.difficulty === "Sedang") &&
    isStringArray(r.ownedIngredients) &&
    isStringArray(r.missingIngredients) &&
    isStringArray(r.basicSeasonings) &&
    isStringArray(r.steps)
  );
}

export function normalizeIngredient(name: string) {
  return name.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 60);
}

export function getFamilyCode(): string {
  const v = read<unknown>(KEYS.code, "");
  return typeof v === "string" ? v : "";
}

export function setFamilyCode(code: string) {
  write(KEYS.code, code.trim().slice(0, 128));
}

export function clearFamilyCode() {
  try {
    window.localStorage.removeItem(KEYS.code);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function getIngredients(): string[] {
  const v = read<unknown>(KEYS.ingredients, []);
  return isStringArray(v) ? v.slice(0, MAX_INGREDIENTS) : [];
}

export function setIngredients(list: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const name = normalizeIngredient(item);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  write(KEYS.ingredients, out.slice(0, MAX_INGREDIENTS));
}

export function addIngredients(names: string[]): number {
  const before = getIngredients();
  setIngredients([...before, ...names]);
  return getIngredients().length - before.length;
}

export function renameIngredient(oldName: string, newName: string) {
  const name = normalizeIngredient(newName);
  if (!name) return;
  setIngredients(getIngredients().map((x) => (x === oldName ? name : x)));
}

export function removeIngredient(name: string) {
  setIngredients(getIngredients().filter((x) => x !== name));
}

export function clearIngredients() {
  write(KEYS.ingredients, []);
}

export function getFavorites(): Recipe[] {
  const v = read<unknown>(KEYS.favorites, []);
  return Array.isArray(v) ? v.filter(isRecipe).slice(0, MAX_FAVORITES) : [];
}

export function isFavorite(id: string) {
  return getFavorites().some((r) => r.id === id);
}

export function saveFavorite(recipe: Recipe) {
  const list = getFavorites().filter((r) => r.id !== recipe.id);
  write(KEYS.favorites, [recipe, ...list].slice(0, MAX_FAVORITES));
}

export function removeFavorite(id: string) {
  write(KEYS.favorites, getFavorites().filter((r) => r.id !== id));
}

export function getLastRecipes(): Recipe[] {
  const v = read<unknown>(KEYS.recipes, []);
  return Array.isArray(v) ? v.filter(isRecipe).slice(0, 5) : [];
}

export function setLastRecipes(recipes: Recipe[]) {
  write(KEYS.recipes, recipes.slice(0, 5));
}

export function findRecipe(id: string): Recipe | null {
  return getLastRecipes().find((r) => r.id === id) ?? getFavorites().find((r) => r.id === id) ?? null;
}

export function getShownTitles(): string[] {
  const v = read<unknown>(KEYS.shownTitles, []);
  return isStringArray(v) ? v.slice(-40) : [];
}

export function addShownTitles(titles: string[]) {
  const merged = [...getShownTitles(), ...titles];
  write(KEYS.shownTitles, Array.from(new Set(merged)).slice(-40));
}

export function clearShownTitles() {
  write(KEYS.shownTitles, []);
}

export function getFilters(): RecipeFilters {
  const v = read<Partial<RecipeFilters>>(KEYS.filters, {});
  return {
    tidakPedas: v?.tidakPedas === true,
    tanpaSantan: v?.tanpaSantan === true,
    cepat: v?.cepat === true,
  };
}

export function setFilters(filters: RecipeFilters) {
  write(KEYS.filters, filters);
}

const NOTE_KEY = "dapur-mamoyy:catatan";

export function setPendingNote(note: string) {
  try {
    window.sessionStorage.setItem(NOTE_KEY, note.slice(0, 300));
  } catch {}
}

export function takePendingNote(): string {
  try {
    const note = window.sessionStorage.getItem(NOTE_KEY) ?? "";
    window.sessionStorage.removeItem(NOTE_KEY);
    return note;
  } catch {
    return "";
  }
}

export type Difficulty = "Mudah" | "Sedang";

export type Recipe = {
  id: string;
  title: string;
  durationMinutes: number;
  difficulty: Difficulty;
  ownedIngredients: string[];
  missingIngredients: string[];
  basicSeasonings: string[];
  steps: string[];
};

export type RecipeFilters = {
  tidakPedas: boolean;
  tanpaSantan: boolean;
  cepat: boolean;
};

export type IdentifyResult = {
  ingredients: string[];
  note: string;
};

export type ApiFailReason = "kode" | "sibuk" | "koneksi" | "kebesaran" | "kosong" | "gagal";

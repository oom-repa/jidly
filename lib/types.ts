export type RecipeSource = "generated" | "lightened" | "manual";

export type Ingredient = {
  name: string;
  amount: number | null;
  unit: string | null;
};

export type Step = {
  text: string;
  timer_seconds: number | null;
};

export type Substitution = {
  original: string;
  replacement: string;
  kcal_saved_per_serving: number;
  note: string;
};

/** Metadata odlehčeného receptu (uloženo v recipes.lightening jsonb). */
export type Lightening = {
  original_text: string;
  original_kcal_per_serving: number | null;
  original_ingredients: Ingredient[];
  substitutions: Substitution[];
  total_kcal_saved_per_serving: number;
  /** Odhad živin na porci (od verze Nutrimation; starší záznamy je nemají). */
  original_nutrition?: Nutrition | null;
  lightened_nutrition?: Nutrition | null;
  /** Odkud recept přišel: vložený text, odkaz (s adresou), nebo fotka. */
  input_kind?: "text" | "url" | "photo";
  source_url?: string | null;
  /** true = uživatel zadal jen název jídla, původní recept je odhad běžné receptury. */
  original_estimated?: boolean;
  /** Pro kolik porcí platí množství zmíněná v postupu a náhradách (recept mohl být uložen s jiným počtem). */
  base_servings?: number;
};

export type Nutrition = { protein_g: number; fat_g: number; carbs_g: number };

export type Recipe = {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  servings: number;
  time_min: number | null;
  kcal_estimate: number | null;
  source: RecipeSource;
  is_favorite: boolean;
  lightening: Lightening | null;
  created_at: string;
  ingredients: Ingredient[];
  steps: Step[];
};

export type RecipeInput = Omit<Recipe, "id" | "user_id" | "created_at" | "is_favorite"> & {
  is_favorite?: boolean;
};

export type PantryItem = {
  id: string;
  name: string;
  is_staple: boolean;
  created_at: string;
};

export type CatalogItem = {
  name: string;
  category: string;
  is_staple_default: boolean;
};

export type ShoppingItem = {
  id: string;
  name: string;
  amount: number | null;
  unit: string | null;
  checked: boolean;
  created_at: string;
};

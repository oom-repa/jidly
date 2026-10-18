import sampleRecipes from "@/data/sample-recipes.json";
import type { CatalogItem, PantryItem, Recipe, RecipeInput, ShoppingItem } from "@/lib/types";
import { bundledCatalog, defaultStaples, normalizeName } from "./catalog";
import type { Repo } from "./types";

const KEY = "jidly:demo:v1";

type State = {
  staplesInitialized: boolean;
  pantry: PantryItem[];
  recipes: Recipe[];
  shopping: ShoppingItem[];
};

const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function sampleAsRecipes(): Recipe[] {
  return (sampleRecipes as Array<Omit<Recipe, "user_id" | "source" | "is_favorite" | "lightening" | "created_at">>).map(
    (r) => ({
      ...r,
      user_id: null,
      source: "manual" as const,
      is_favorite: false,
      lightening: null,
      created_at: "2026-01-01T00:00:00.000Z",
    }),
  );
}

function load(): State {
  if (typeof window === "undefined") {
    return { staplesInitialized: false, pantry: [], recipes: [], shopping: [] };
  }
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    // ignore
  }
  return { staplesInitialized: false, pantry: [], recipes: sampleAsRecipes(), shopping: [] };
}

function save(state: State) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // ignore (private mode apod.)
  }
}

/** Demo režim: vše jen v prohlížeči. */
export class LocalRepo implements Repo {
  readonly mode = "local" as const;
  private state: State;

  constructor() {
    this.state = load();
  }

  private commit() {
    save(this.state);
  }

  async listCatalog(): Promise<CatalogItem[]> {
    return bundledCatalog;
  }

  async listPantry() {
    return [...this.state.pantry];
  }

  async addPantryItem(name: string, isStaple = false) {
    const norm = normalizeName(name);
    const existing = this.state.pantry.find((p) => normalizeName(p.name) === norm);
    if (existing) {
      if (existing.is_staple !== isStaple) {
        existing.is_staple = isStaple;
        this.commit();
      }
      return existing;
    }
    const item: PantryItem = { id: uuid(), name: norm, is_staple: isStaple, created_at: new Date().toISOString() };
    this.state.pantry.push(item);
    this.commit();
    return item;
  }

  async removePantryItem(id: string) {
    this.state.pantry = this.state.pantry.filter((p) => p.id !== id);
    this.commit();
  }

  async ensureDefaultStaples() {
    if (this.state.staplesInitialized) return;
    for (const s of defaultStaples) await this.addPantryItem(s, true);
    this.state.staplesInitialized = true;
    this.commit();
  }

  async listRecipes() {
    return [...this.state.recipes].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  async getRecipe(id: string) {
    return this.state.recipes.find((r) => r.id === id) ?? null;
  }

  async saveRecipe(input: RecipeInput) {
    const recipe: Recipe = {
      id: uuid(),
      user_id: "demo",
      created_at: new Date().toISOString(),
      is_favorite: input.is_favorite ?? false,
      title: input.title,
      description: input.description,
      servings: input.servings,
      time_min: input.time_min,
      kcal_estimate: input.kcal_estimate,
      source: input.source,
      lightening: input.lightening,
      ingredients: input.ingredients,
      steps: input.steps,
    };
    this.state.recipes.push(recipe);
    this.commit();
    return recipe;
  }

  async setFavorite(id: string, value: boolean) {
    const r = this.state.recipes.find((x) => x.id === id);
    if (r) {
      r.is_favorite = value;
      this.commit();
    }
  }

  async deleteRecipe(id: string) {
    this.state.recipes = this.state.recipes.filter((r) => r.id !== id);
    this.commit();
  }

  async listShopping() {
    return [...this.state.shopping];
  }

  async addShoppingItems(names: string[]) {
    for (const name of names) {
      const norm = normalizeName(name);
      if (!norm) continue;
      const existing = this.state.shopping.find((s) => normalizeName(s.name) === norm);
      if (existing) {
        existing.checked = false;
        continue;
      }
      this.state.shopping.push({ id: uuid(), name: norm, checked: false, created_at: new Date().toISOString() });
    }
    this.commit();
  }

  async setShoppingChecked(id: string, checked: boolean) {
    const s = this.state.shopping.find((x) => x.id === id);
    if (s) {
      s.checked = checked;
      this.commit();
    }
  }

  async removeShoppingItem(id: string) {
    this.state.shopping = this.state.shopping.filter((s) => s.id !== id);
    this.commit();
  }

  async clearCheckedShopping() {
    this.state.shopping = this.state.shopping.filter((s) => !s.checked);
    this.commit();
  }
}

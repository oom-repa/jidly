import type { CatalogItem, PantryItem, Recipe, RecipeInput, ShoppingItem } from "@/lib/types";

/**
 * Datová vrstva. Dvě implementace:
 *  - SupabaseRepo (produkce, schéma `jidly`, RLS)
 *  - LocalRepo (demo režim bez env: localStorage; používá se i v Playwright testech)
 */
export interface Repo {
  readonly mode: "supabase" | "local";

  listCatalog(): Promise<CatalogItem[]>;

  listPantry(): Promise<PantryItem[]>;
  addPantryItem(name: string, isStaple?: boolean): Promise<PantryItem>;
  removePantryItem(id: string): Promise<void>;
  /** Při prvním použití zapne výchozí základní potraviny. */
  ensureDefaultStaples(): Promise<void>;

  listRecipes(): Promise<Recipe[]>;
  getRecipe(id: string): Promise<Recipe | null>;
  saveRecipe(input: RecipeInput): Promise<Recipe>;
  setFavorite(id: string, value: boolean): Promise<void>;
  deleteRecipe(id: string): Promise<void>;

  listShopping(): Promise<ShoppingItem[]>;
  addShoppingItems(names: string[]): Promise<void>;
  setShoppingChecked(id: string, checked: boolean): Promise<void>;
  removeShoppingItem(id: string): Promise<void>;
  clearCheckedShopping(): Promise<void>;
}

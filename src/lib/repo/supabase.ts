import type { JidlyClient } from "@/lib/supabase/client";
import type { CatalogItem, Ingredient, PantryItem, Recipe, RecipeInput, ShoppingItem, Step } from "@/lib/types";
import { bundledCatalog, defaultStaples, normalizeName } from "./catalog";
import type { Repo } from "./types";

type RecipeRow = {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  servings: number;
  time_min: number | null;
  kcal_estimate: number | null;
  source: Recipe["source"];
  is_favorite: boolean;
  lightening: Recipe["lightening"];
  created_at: string;
  recipe_ingredients: Array<{ position: number; name: string; amount: number | null; unit: string | null }>;
  recipe_steps: Array<{ position: number; text: string; timer_seconds: number | null }>;
};

const RECIPE_SELECT =
  "id,user_id,title,description,servings,time_min,kcal_estimate,source,is_favorite,lightening,created_at," +
  "recipe_ingredients(position,name,amount,unit),recipe_steps(position,text,timer_seconds)";

function rowToRecipe(row: RecipeRow): Recipe {
  const ingredients: Ingredient[] = [...row.recipe_ingredients]
    .sort((a, b) => a.position - b.position)
    .map((i) => ({ name: i.name, amount: i.amount === null ? null : Number(i.amount), unit: i.unit }));
  const steps: Step[] = [...row.recipe_steps]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({ text: s.text, timer_seconds: s.timer_seconds }));
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    servings: row.servings,
    time_min: row.time_min,
    kcal_estimate: row.kcal_estimate,
    source: row.source,
    is_favorite: row.is_favorite,
    lightening: row.lightening,
    created_at: row.created_at,
    ingredients,
    steps,
  };
}

function fail(prefix: string, error: { message: string } | null): never {
  throw new Error(`${prefix}: ${error?.message ?? "neznámá chyba"}`);
}

export class SupabaseRepo implements Repo {
  readonly mode = "supabase" as const;

  constructor(
    private readonly sb: JidlyClient,
    private readonly userId: string,
  ) {}

  async listCatalog(): Promise<CatalogItem[]> {
    const { data, error } = await this.sb
      .from("ingredient_catalog")
      .select("name,category,is_staple_default")
      .order("name");
    if (error || !data || data.length === 0) return bundledCatalog;
    return data;
  }

  async listPantry(): Promise<PantryItem[]> {
    const { data, error } = await this.sb
      .from("pantry_items")
      .select("id,name,is_staple,created_at")
      .order("created_at");
    if (error) fail("Načtení spíže selhalo", error);
    return data ?? [];
  }

  async addPantryItem(name: string, isStaple = false): Promise<PantryItem> {
    const norm = normalizeName(name);
    const existing = (await this.listPantry()).find((p) => normalizeName(p.name) === norm);
    if (existing) {
      if (existing.is_staple !== isStaple) {
        const { error } = await this.sb.from("pantry_items").update({ is_staple: isStaple }).eq("id", existing.id);
        if (error) fail("Úprava položky selhala", error);
      }
      return { ...existing, is_staple: isStaple };
    }
    const { data, error } = await this.sb
      .from("pantry_items")
      .insert({ user_id: this.userId, name: norm, is_staple: isStaple })
      .select("id,name,is_staple,created_at")
      .single();
    if (error || !data) fail("Přidání do spíže selhalo", error);
    return data;
  }

  async removePantryItem(id: string) {
    const { error } = await this.sb.from("pantry_items").delete().eq("id", id);
    if (error) fail("Odebrání ze spíže selhalo", error);
  }

  async ensureDefaultStaples() {
    const { data } = await this.sb
      .from("user_settings")
      .select("staples_initialized")
      .eq("user_id", this.userId)
      .maybeSingle();
    if (data?.staples_initialized) return;
    const existing = new Set((await this.listPantry()).map((p) => normalizeName(p.name)));
    const rows = defaultStaples
      .filter((s) => !existing.has(normalizeName(s)))
      .map((s) => ({ user_id: this.userId, name: s, is_staple: true }));
    if (rows.length) {
      const { error } = await this.sb.from("pantry_items").insert(rows);
      if (error) fail("Inicializace základních potravin selhala", error);
    }
    const { error } = await this.sb
      .from("user_settings")
      .upsert({ user_id: this.userId, staples_initialized: true }, { onConflict: "user_id" });
    if (error) fail("Uložení nastavení selhalo", error);
  }

  async listRecipes(): Promise<Recipe[]> {
    const { data, error } = await this.sb
      .from("recipes")
      .select(RECIPE_SELECT)
      .order("created_at", { ascending: false });
    if (error) fail("Načtení kuchařky selhalo", error);
    return ((data ?? []) as unknown as RecipeRow[]).map(rowToRecipe);
  }

  async getRecipe(id: string): Promise<Recipe | null> {
    const { data, error } = await this.sb.from("recipes").select(RECIPE_SELECT).eq("id", id).maybeSingle();
    if (error) fail("Načtení receptu selhalo", error);
    return data ? rowToRecipe(data as unknown as RecipeRow) : null;
  }

  async saveRecipe(input: RecipeInput): Promise<Recipe> {
    const { data: rec, error } = await this.sb
      .from("recipes")
      .insert({
        user_id: this.userId,
        title: input.title,
        description: input.description,
        servings: input.servings,
        time_min: input.time_min,
        kcal_estimate: input.kcal_estimate,
        source: input.source,
        is_favorite: input.is_favorite ?? false,
        lightening: input.lightening,
      })
      .select("id,created_at")
      .single();
    if (error || !rec) fail("Uložení receptu selhalo", error);

    if (input.ingredients.length) {
      const { error: e1 } = await this.sb.from("recipe_ingredients").insert(
        input.ingredients.map((i, position) => ({
          recipe_id: rec.id,
          position,
          name: i.name,
          amount: i.amount,
          unit: i.unit,
        })),
      );
      if (e1) fail("Uložení ingrediencí selhalo", e1);
    }
    if (input.steps.length) {
      const { error: e2 } = await this.sb.from("recipe_steps").insert(
        input.steps.map((s, position) => ({
          recipe_id: rec.id,
          position,
          text: s.text,
          timer_seconds: s.timer_seconds,
        })),
      );
      if (e2) fail("Uložení kroků selhalo", e2);
    }
    return {
      id: rec.id,
      user_id: this.userId,
      created_at: rec.created_at,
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
  }

  async setFavorite(id: string, value: boolean) {
    const { error } = await this.sb.from("recipes").update({ is_favorite: value }).eq("id", id);
    if (error) fail("Změna oblíbeného selhala", error);
  }

  async deleteRecipe(id: string) {
    const { error } = await this.sb.from("recipes").delete().eq("id", id);
    if (error) fail("Smazání receptu selhalo", error);
  }

  async listShopping(): Promise<ShoppingItem[]> {
    const { data, error } = await this.sb
      .from("shopping_list")
      .select("id,name,checked,created_at")
      .order("created_at");
    if (error) fail("Načtení nákupního seznamu selhalo", error);
    return data ?? [];
  }

  async addShoppingItems(names: string[]) {
    const current = await this.listShopping();
    const byName = new Map(current.map((s) => [normalizeName(s.name), s]));
    const toInsert: { user_id: string; name: string }[] = [];
    const toUncheck: string[] = [];
    for (const raw of names) {
      const norm = normalizeName(raw);
      if (!norm) continue;
      const ex = byName.get(norm);
      if (ex) {
        if (ex.checked) toUncheck.push(ex.id);
      } else if (!toInsert.some((t) => t.name === norm)) {
        toInsert.push({ user_id: this.userId, name: norm });
      }
    }
    if (toInsert.length) {
      const { error } = await this.sb.from("shopping_list").insert(toInsert);
      if (error) fail("Přidání do nákupního seznamu selhalo", error);
    }
    if (toUncheck.length) {
      const { error } = await this.sb.from("shopping_list").update({ checked: false }).in("id", toUncheck);
      if (error) fail("Úprava nákupního seznamu selhala", error);
    }
  }

  async setShoppingChecked(id: string, checked: boolean) {
    const { error } = await this.sb.from("shopping_list").update({ checked }).eq("id", id);
    if (error) fail("Úprava nákupního seznamu selhala", error);
  }

  async removeShoppingItem(id: string) {
    const { error } = await this.sb.from("shopping_list").delete().eq("id", id);
    if (error) fail("Odebrání položky selhalo", error);
  }

  async clearCheckedShopping() {
    const { error } = await this.sb.from("shopping_list").delete().eq("checked", true).eq("user_id", this.userId);
    if (error) fail("Vyčištění seznamu selhalo", error);
  }
}

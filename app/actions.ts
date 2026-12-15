"use server";

// Datová vrstva appky: každá funkce ověří přihlášení a pracuje jen s daty přihlášeného uživatele
// (náhrada RLS z původní Supabase verze). Volají se z klientských komponent jako server actions.

import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { defaultStaples, normalizeName } from "@/lib/catalog";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import { resetDemoData } from "@/lib/demo-data";
import { pantryItems, recipeIngredients, recipes, recipeSteps, shoppingList, userSettings } from "@/lib/schema";
import type { PantryItem, Recipe, RecipeInput, ShoppingItem } from "@/lib/types";

// ---------- Spíž ----------

export async function listPantry(): Promise<PantryItem[]> {
  const user = await requireUser();
  const rows = await db().select().from(pantryItems).where(eq(pantryItems.userId, user.id)).orderBy(asc(pantryItems.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name, is_staple: r.isStaple, created_at: r.createdAt }));
}

/** Přidá surovinu do spíže; existující jen přepne mezi běžnou a základní. */
export async function addPantryItem(name: string, isStaple = false): Promise<void> {
  const user = await requireUser();
  const norm = normalizeName(name);
  const [existing] = await db()
    .select()
    .from(pantryItems)
    .where(and(eq(pantryItems.userId, user.id), eq(sql`lower(${pantryItems.name})`, norm)));
  if (existing) await db().update(pantryItems).set({ isStaple }).where(eq(pantryItems.id, existing.id));
  else await db().insert(pantryItems).values({ userId: user.id, name: norm, isStaple });
}

export async function removePantryItem(id: string): Promise<void> {
  const user = await requireUser();
  await db().delete(pantryItems).where(and(eq(pantryItems.id, id), eq(pantryItems.userId, user.id)));
}

/** Při prvním použití zapne výchozí základní potraviny. */
export async function ensureDefaultStaples(): Promise<void> {
  const user = await requireUser();
  const [settings] = await db().select().from(userSettings).where(eq(userSettings.userId, user.id));
  if (settings?.staplesInitialized) return;
  await db()
    .insert(pantryItems)
    .values(defaultStaples.map((name) => ({ userId: user.id, name, isStaple: true })))
    .onConflictDoNothing();
  await db()
    .insert(userSettings)
    .values({ userId: user.id, staplesInitialized: true })
    .onConflictDoUpdate({ target: userSettings.userId, set: { staplesInitialized: true } });
}

// ---------- Recepty ----------

/** Vlastní recepty + ukázkové (user_id NULL). */
const visibleTo = (userId: string) => or(eq(recipes.userId, userId), isNull(recipes.userId));

async function loadRecipes(where: ReturnType<typeof and>): Promise<Recipe[]> {
  const rows = await db().select().from(recipes).where(where).orderBy(desc(recipes.createdAt));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [ingredients, steps] = await Promise.all([
    db().select().from(recipeIngredients).where(inArray(recipeIngredients.recipeId, ids)).orderBy(asc(recipeIngredients.position)),
    db().select().from(recipeSteps).where(inArray(recipeSteps.recipeId, ids)).orderBy(asc(recipeSteps.position)),
  ]);
  return rows.map((r) => ({
    id: r.id,
    user_id: r.userId,
    title: r.title,
    description: r.description,
    servings: r.servings,
    time_min: r.timeMin,
    kcal_estimate: r.kcalEstimate,
    source: r.source,
    is_favorite: r.isFavorite,
    lightening: r.lightening,
    created_at: r.createdAt,
    ingredients: ingredients
      .filter((i) => i.recipeId === r.id)
      .map((i) => ({ name: i.name, amount: i.amount, unit: i.unit })),
    steps: steps.filter((s) => s.recipeId === r.id).map((s) => ({ text: s.text, timer_seconds: s.timerSeconds })),
  }));
}

export async function listRecipes(): Promise<Recipe[]> {
  const user = await requireUser();
  return loadRecipes(visibleTo(user.id));
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  const user = await requireUser();
  const [recipe] = await loadRecipes(and(eq(recipes.id, id), visibleTo(user.id)));
  return recipe ?? null;
}

export async function saveRecipe(input: RecipeInput): Promise<Recipe> {
  const user = await requireUser();
  const id = await db().transaction(async (tx) => {
    const [row] = await tx
      .insert(recipes)
      .values({
        userId: user.id,
        title: input.title,
        description: input.description,
        servings: input.servings,
        timeMin: input.time_min,
        kcalEstimate: input.kcal_estimate,
        source: input.source,
        isFavorite: input.is_favorite ?? false,
        lightening: input.lightening,
      })
      .returning({ id: recipes.id });
    if (input.ingredients.length) {
      await tx
        .insert(recipeIngredients)
        .values(input.ingredients.map((i, position) => ({ recipeId: row.id, position, name: i.name, amount: i.amount, unit: i.unit })));
    }
    if (input.steps.length) {
      await tx
        .insert(recipeSteps)
        .values(input.steps.map((s, position) => ({ recipeId: row.id, position, text: s.text, timerSeconds: s.timer_seconds })));
    }
    return row.id;
  });
  return (await getRecipe(id))!;
}

export async function setFavorite(id: string, value: boolean): Promise<void> {
  const user = await requireUser();
  await db().update(recipes).set({ isFavorite: value }).where(and(eq(recipes.id, id), eq(recipes.userId, user.id)));
}

export async function deleteRecipe(id: string): Promise<void> {
  const user = await requireUser();
  await db().delete(recipes).where(and(eq(recipes.id, id), eq(recipes.userId, user.id)));
}

// ---------- Nákupní seznam ----------

export async function listShopping(): Promise<ShoppingItem[]> {
  const user = await requireUser();
  const rows = await db().select().from(shoppingList).where(eq(shoppingList.userId, user.id)).orderBy(asc(shoppingList.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name, checked: r.checked, created_at: r.createdAt }));
}

/** Přidá položky; ty, které už v seznamu jsou, jen znovu odškrtne. */
export async function addShoppingItems(names: string[]): Promise<void> {
  const user = await requireUser();
  const current = await listShopping();
  const byName = new Map(current.map((s) => [normalizeName(s.name), s]));
  const fresh = [...new Set(names.map(normalizeName).filter(Boolean))];
  const toInsert = fresh.filter((n) => !byName.has(n));
  const toUncheck = fresh.map((n) => byName.get(n)).filter((s) => s?.checked).map((s) => s!.id);
  if (toInsert.length) await db().insert(shoppingList).values(toInsert.map((name) => ({ userId: user.id, name })));
  if (toUncheck.length) {
    await db()
      .update(shoppingList)
      .set({ checked: false })
      .where(and(eq(shoppingList.userId, user.id), inArray(shoppingList.id, toUncheck)));
  }
}

export async function setShoppingChecked(id: string, checked: boolean): Promise<void> {
  const user = await requireUser();
  await db().update(shoppingList).set({ checked }).where(and(eq(shoppingList.id, id), eq(shoppingList.userId, user.id)));
}

export async function removeShoppingItem(id: string): Promise<void> {
  const user = await requireUser();
  await db().delete(shoppingList).where(and(eq(shoppingList.id, id), eq(shoppingList.userId, user.id)));
}

export async function clearCheckedShopping(): Promise<void> {
  const user = await requireUser();
  await db().delete(shoppingList).where(and(eq(shoppingList.userId, user.id), eq(shoppingList.checked, true)));
}

// ---------- Smyčka zásob ----------

/** Koupené (odškrtnuté) položky nákupu přesune do spíže. Vrátí počet přesunutých. */
export async function moveCheckedToPantry(): Promise<number> {
  const user = await requireUser();
  const checked = await db()
    .select()
    .from(shoppingList)
    .where(and(eq(shoppingList.userId, user.id), eq(shoppingList.checked, true)));
  if (!checked.length) return 0;
  const names = [...new Set(checked.map((s) => normalizeName(s.name)).filter(Boolean))];
  await db().transaction(async (tx) => {
    // Unikátní index (user_id, lower(name)): co už ve spíži je, se jen přeskočí.
    if (names.length) await tx.insert(pantryItems).values(names.map((name) => ({ userId: user.id, name }))).onConflictDoNothing();
    await tx.delete(shoppingList).where(and(eq(shoppingList.userId, user.id), eq(shoppingList.checked, true)));
  });
  return checked.length;
}

/** Po dovaření: odebere ze spíže, co došlo; volitelně to rovnou dá na nákupní seznam. */
export async function consumePantryItems(ids: string[], addToShopping: boolean): Promise<void> {
  const user = await requireUser();
  if (!ids.length) return;
  const removed = await db()
    .delete(pantryItems)
    .where(and(eq(pantryItems.userId, user.id), inArray(pantryItems.id, ids)))
    .returning({ name: pantryItems.name });
  if (addToShopping && removed.length) await addShoppingItems(removed.map((r) => r.name));
}

// ---------- Demo ----------

/** „Přegenerovat demo data“: jen pro demo účty; smaže jejich data a nahraje výchozí sadu. */
export async function regenerateDemoData(): Promise<void> {
  const user = await requireUser();
  if (!isDemoEmail(user.email)) throw new Error("Přegenerovat jde jen demo účet");
  await resetDemoData(user.id);
}

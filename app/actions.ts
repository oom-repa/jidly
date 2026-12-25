"use server";

// Datová vrstva appky: každá funkce ověří přihlášení a pracuje jen s daty přihlášeného uživatele
// (náhrada RLS z původní Supabase verze). Volají se z klientských komponent jako server actions.

import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { deleteUserAccount, deleteUserContent, hasPassword } from "@/lib/account";
import { checkPassword, requireUser } from "@/lib/auth";
import { AUTH_LIMIT_MESSAGE, takeAuthSlot } from "@/lib/auth-limit";
import { defaultStaples, normalizeName } from "@/lib/catalog";
import { db } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo-account";
import { resetDemoData } from "@/lib/demo-data";
import { HISTORY_LIMIT, HistoryEntrySchema, type HistoryDetail, type HistoryEntry, type HistoryItem } from "@/lib/history";
import {
  ACCOUNT_LIMITS,
  FlagSchema,
  IdListSchema,
  IdSchema,
  NameSchema,
  PasswordSchema,
  RecipeInputSchema,
  ShoppingItemsSchema,
} from "@/lib/input-schemas";
import { mergeShopping } from "@/lib/shopping";
import { lightenHistory, pantryItems, recipeFavorites, recipeIngredients, recipes, recipeSteps, shoppingList, userSettings } from "@/lib/schema";
import type { Ingredient, PantryItem, Recipe, RecipeInput, ShoppingItem } from "@/lib/types";

type OwnedTable = typeof recipes | typeof pantryItems | typeof shoppingList;

/** Strop počtu položek na účet, ať jeden účet nezaplní databázi. */
async function requireRoom(table: OwnedTable, userId: string, adding: number, max: number) {
  const [row] = await db().select({ n: sql<number>`count(*)::int` }).from(table).where(eq(table.userId, userId));
  if (row.n + adding > max) throw new Error("Účet je plný");
}

// ---------- Spíž ----------

export async function listPantry(): Promise<PantryItem[]> {
  const user = await requireUser();
  const rows = await db().select().from(pantryItems).where(eq(pantryItems.userId, user.id)).orderBy(asc(pantryItems.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name, is_staple: r.isStaple, created_at: r.createdAt }));
}

/** Přidá surovinu do spíže; existující jen přepne mezi běžnou a základní. */
export async function addPantryItem(name: string, isStaple = false): Promise<void> {
  const user = await requireUser();
  const norm = normalizeName(NameSchema.parse(name));
  FlagSchema.parse(isStaple);
  const [existing] = await db()
    .select()
    .from(pantryItems)
    .where(and(eq(pantryItems.userId, user.id), eq(sql`lower(${pantryItems.name})`, norm)));
  if (existing) {
    await db().update(pantryItems).set({ isStaple }).where(and(eq(pantryItems.id, existing.id), eq(pantryItems.userId, user.id)));
  } else {
    await requireRoom(pantryItems, user.id, 1, ACCOUNT_LIMITS.pantry);
    await db().insert(pantryItems).values({ userId: user.id, name: norm, isStaple });
  }
}

export async function removePantryItem(id: string): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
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

async function loadRecipes(userId: string, where: ReturnType<typeof and>): Promise<Recipe[]> {
  const rows = await db().select().from(recipes).where(where).orderBy(desc(recipes.createdAt));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [ingredients, steps, favorites] = await Promise.all([
    db().select().from(recipeIngredients).where(inArray(recipeIngredients.recipeId, ids)).orderBy(asc(recipeIngredients.position)),
    db().select().from(recipeSteps).where(inArray(recipeSteps.recipeId, ids)).orderBy(asc(recipeSteps.position)),
    db().select().from(recipeFavorites).where(and(eq(recipeFavorites.userId, userId), inArray(recipeFavorites.recipeId, ids))),
  ]);
  const favoriteIds = new Set(favorites.map((f) => f.recipeId));
  return rows.map((r) => ({
    id: r.id,
    user_id: r.userId,
    title: r.title,
    description: r.description,
    servings: r.servings,
    time_min: r.timeMin,
    kcal_estimate: r.kcalEstimate,
    source: r.source,
    is_favorite: r.userId === null ? favoriteIds.has(r.id) : r.isFavorite,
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
  return loadRecipes(user.id, visibleTo(user.id));
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  const user = await requireUser();
  if (!IdSchema.safeParse(id).success) return null; // překlep v adrese = recept neexistuje
  const [recipe] = await loadRecipes(user.id, and(eq(recipes.id, id), visibleTo(user.id)));
  return recipe ?? null;
}

export async function saveRecipe(recipe: RecipeInput): Promise<Recipe> {
  const user = await requireUser();
  const input = RecipeInputSchema.parse(recipe);
  await requireRoom(recipes, user.id, 1, ACCOUNT_LIMITS.recipes);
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

/** Vlastní recept má příznak přímo u sebe, oblíbená ukázka (user_id NULL) se pamatuje zvlášť pro uživatele. */
export async function setFavorite(id: string, value: boolean): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
  FlagSchema.parse(value);
  const [recipe] = await db().select({ userId: recipes.userId }).from(recipes).where(and(eq(recipes.id, id), visibleTo(user.id)));
  if (!recipe) return;
  if (recipe.userId !== null) {
    await db().update(recipes).set({ isFavorite: value }).where(and(eq(recipes.id, id), eq(recipes.userId, user.id)));
  } else if (value) {
    await db().insert(recipeFavorites).values({ userId: user.id, recipeId: id }).onConflictDoNothing();
  } else {
    await db().delete(recipeFavorites).where(and(eq(recipeFavorites.userId, user.id), eq(recipeFavorites.recipeId, id)));
  }
}

export async function deleteRecipe(id: string): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
  await db().delete(recipes).where(and(eq(recipes.id, id), eq(recipes.userId, user.id)));
}

// ---------- Historie odlehčení ----------

/** Zapíše odlehčení do historie a smaže záznamy nad limit. Vrátí id záznamu. */
export async function addLightenHistory(entry: HistoryEntry): Promise<string> {
  const user = await requireUser();
  const values = HistoryEntrySchema.parse(entry);
  return db().transaction(async (tx) => {
    const [row] = await tx.insert(lightenHistory).values({ userId: user.id, ...values }).returning({ id: lightenHistory.id });
    const old = tx
      .select({ id: lightenHistory.id })
      .from(lightenHistory)
      .where(eq(lightenHistory.userId, user.id))
      .orderBy(desc(lightenHistory.createdAt))
      .offset(HISTORY_LIMIT);
    await tx.delete(lightenHistory).where(and(eq(lightenHistory.userId, user.id), inArray(lightenHistory.id, old)));
    return row.id;
  });
}

export async function listLightenHistory(): Promise<HistoryItem[]> {
  const user = await requireUser();
  return db()
    .select({
      id: lightenHistory.id,
      title: sql<string>`${lightenHistory.result}->>'title'`,
      kcal_saved: sql<number>`(${lightenHistory.result}->>'total_kcal_saved_per_serving')::float8`,
      recipe_id: lightenHistory.recipeId,
      created_at: lightenHistory.createdAt,
    })
    .from(lightenHistory)
    .where(eq(lightenHistory.userId, user.id))
    .orderBy(desc(lightenHistory.createdAt))
    .limit(HISTORY_LIMIT);
}

export async function getLightenHistory(id: string): Promise<HistoryDetail | null> {
  const user = await requireUser();
  if (!IdSchema.safeParse(id).success) return null;
  const [row] = await db().select().from(lightenHistory).where(and(eq(lightenHistory.id, id), eq(lightenHistory.userId, user.id)));
  return row ? { id: row.id, input: row.input, result: row.result, servings: row.servings, recipe_id: row.recipeId } : null;
}

/** Poznamená, že z odlehčení vznikl recept v Mých receptech (počet porcí převezme z něj). */
export async function linkLightenHistory(id: string, recipeId: string): Promise<void> {
  const user = await requireUser();
  IdListSchema.parse([id, recipeId]);
  const [recipe] = await db().select({ servings: recipes.servings }).from(recipes).where(and(eq(recipes.id, recipeId), eq(recipes.userId, user.id)));
  if (!recipe) return;
  await db()
    .update(lightenHistory)
    .set({ recipeId, servings: recipe.servings })
    .where(and(eq(lightenHistory.id, id), eq(lightenHistory.userId, user.id)));
}

export async function removeLightenHistory(id: string): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
  await db().delete(lightenHistory).where(and(eq(lightenHistory.id, id), eq(lightenHistory.userId, user.id)));
}

// ---------- Nákupní seznam ----------

export async function listShopping(): Promise<ShoppingItem[]> {
  const user = await requireUser();
  const rows = await db().select().from(shoppingList).where(eq(shoppingList.userId, user.id)).orderBy(asc(shoppingList.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name, amount: r.amount, unit: r.unit, checked: r.checked, created_at: r.createdAt }));
}

/** Přidá suroviny do nákupu; stejnou surovinu se stejnou jednotkou sečte (lib/shopping.ts). */
export async function addShoppingItems(items: Ingredient[]): Promise<void> {
  const user = await requireUser();
  const added = ShoppingItemsSchema.parse(items).map((i) => ({ ...i, name: normalizeName(i.name) }));
  const { insert, update } = mergeShopping(await listShopping(), added);
  if (!insert.length && !update.length) return;
  if (insert.length) await requireRoom(shoppingList, user.id, insert.length, ACCOUNT_LIMITS.shopping);
  await db().transaction(async (tx) => {
    if (insert.length) await tx.insert(shoppingList).values(insert.map(({ name, amount, unit }) => ({ userId: user.id, name, amount, unit })));
    for (const { id, amount, unit, checked } of update) {
      await tx.update(shoppingList).set({ amount, unit, checked }).where(and(eq(shoppingList.id, id), eq(shoppingList.userId, user.id)));
    }
  });
}

export async function setShoppingChecked(id: string, checked: boolean): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
  FlagSchema.parse(checked);
  await db().update(shoppingList).set({ checked }).where(and(eq(shoppingList.id, id), eq(shoppingList.userId, user.id)));
}

export async function removeShoppingItem(id: string): Promise<void> {
  const user = await requireUser();
  IdSchema.parse(id);
  await db().delete(shoppingList).where(and(eq(shoppingList.id, id), eq(shoppingList.userId, user.id)));
}

export async function clearCheckedShopping(): Promise<void> {
  const user = await requireUser();
  await db().delete(shoppingList).where(and(eq(shoppingList.userId, user.id), eq(shoppingList.checked, true)));
}

/** „Smazat vše“: vyprázdní celý nákupní seznam. */
export async function clearShopping(): Promise<void> {
  const user = await requireUser();
  await db().delete(shoppingList).where(eq(shoppingList.userId, user.id));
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
  await requireRoom(pantryItems, user.id, names.length, ACCOUNT_LIMITS.pantry);
  await db().transaction(async (tx) => {
    // Unikátní index (user_id, lower(name)): co už ve spíži je, se jen přeskočí.
    if (names.length) await tx.insert(pantryItems).values(names.map((name) => ({ userId: user.id, name }))).onConflictDoNothing();
    await tx.delete(shoppingList).where(and(eq(shoppingList.userId, user.id), eq(shoppingList.checked, true)));
  });
  return names.length;
}

/** Po dovaření: odebere ze spíže, co došlo; volitelně to rovnou dá na nákupní seznam. */
export async function consumePantryItems(ids: string[], addToShopping: boolean): Promise<void> {
  const user = await requireUser();
  IdListSchema.parse(ids);
  if (!ids.length) return;
  const removed = await db()
    .delete(pantryItems)
    .where(and(eq(pantryItems.userId, user.id), inArray(pantryItems.id, ids)))
    .returning({ name: pantryItems.name });
  if (addToShopping && removed.length) await addShoppingItems(removed.map((r) => ({ name: r.name, amount: null, unit: null })));
}

// ---------- Demo ----------

/** „Přegenerovat demo data“: jen pro demo účty; smaže jejich data a nahraje výchozí sadu. */
export async function regenerateDemoData(): Promise<void> {
  const user = await requireUser();
  if (!isDemoEmail(user.email)) throw new Error("Přegenerovat jde jen demo účet");
  await resetDemoData(user.id);
}

// ---------- Účet ----------

/** „Smazat moje data“: účet zůstane, začne prázdný. */
export async function deleteMyData(): Promise<void> {
  const user = await requireUser();
  if (isDemoEmail(user.email)) throw new Error("Ukázkový účet smazat nejde");
  await deleteUserContent(user.id);
}

/** Smaže účet i všechna data. Potvrzuje se heslem, u účtu bez hesla (Google) opsáním e-mailu. Vrací hlášku, když se nesmazal, jinak null. */
export async function deleteMyAccount(confirmation: string): Promise<string | null> {
  const user = await requireUser();
  if (isDemoEmail(user.email)) throw new Error("Ukázkový účet smazat nejde");
  if (!(await hasPassword(user.id))) {
    if (NameSchema.parse(confirmation).toLowerCase() !== user.email.toLowerCase()) return "E-mail nesedí.";
    await deleteUserAccount(user.id);
    return null;
  }
  if (!PasswordSchema.safeParse(confirmation).success) return "Zadejte heslo.";
  const requestHeaders = await headers();
  if (!(await takeAuthSlot(db(), requestHeaders, "sign-in"))) return AUTH_LIMIT_MESSAGE;
  if (!(await checkPassword(user.email, confirmation, requestHeaders.get("origin") ?? ""))) return "Heslo nesedí.";
  await deleteUserAccount(user.id);
  return null;
}

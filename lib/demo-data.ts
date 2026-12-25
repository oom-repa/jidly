import { eq, sql } from "drizzle-orm";
import { db } from "./db";
import { isDemoEmail } from "./demo-account";
import { DEMO_HISTORY, DEMO_PANTRY, DEMO_RECIPES, DEMO_SHOPPING, daysAgo } from "./demo-seed";
import { demoSeeded, lightenHistory, pantryItems, recipeFavorites, recipeIngredients, recipes, recipeSteps, shoppingList, signupRefs, userSettings } from "./schema";

// Ukázková data pro nového uživatele, ať po přihlášení nevidí prázdnou appku (obsah v lib/demo-seed.ts).

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

/** Vloží výchozí sadu; datumy relativně k dnešku. */
async function insertDemoData(tx: Tx, userId: string) {
  const now = new Date();
  const recipeIds = new Map<string, string>();
  for (const r of DEMO_RECIPES) {
    const [recipe] = await tx
      .insert(recipes)
      .values({
        userId,
        title: r.title,
        description: r.description,
        servings: r.servings,
        timeMin: r.timeMin,
        kcalEstimate: r.kcal,
        source: r.source,
        isFavorite: r.favorite,
        lightening: r.lightening ?? null,
        createdAt: daysAgo(r.daysAgo, now),
      })
      .returning({ id: recipes.id });
    recipeIds.set(r.title, recipe.id);
    await tx
      .insert(recipeIngredients)
      .values(r.ingredients.map(([name, amount, unit], position) => ({ recipeId: recipe.id, position, name, amount, unit })));
    await tx
      .insert(recipeSteps)
      .values(r.steps.map(([text, timerSeconds], position) => ({ recipeId: recipe.id, position, text, timerSeconds })));
  }
  await tx.insert(lightenHistory).values(
    DEMO_HISTORY.map(({ input, result, servings, savedAs, daysAgo: days }) => ({
      userId,
      input,
      result,
      servings,
      recipeId: savedAs ? recipeIds.get(savedAs) : null,
      createdAt: daysAgo(days, now),
    })),
  );
  await tx
    .insert(pantryItems)
    .values(DEMO_PANTRY.map((name, i) => ({ userId, name, createdAt: daysAgo(2, now, -i) })))
    .onConflictDoNothing();
  await tx.insert(shoppingList).values(DEMO_SHOPPING.map(([name, amount, unit], i) => ({ userId, name, amount, unit, createdAt: daysAgo(0, now, 2 - i) })));
}

/** Poslední 3:00 pražského času: od té doby má být sdílený demo účet ve výchozím stavu. */
const lastNight = sql`(date_trunc('day', now() AT TIME ZONE 'Europe/Prague' - interval '3 hours') + interval '3 hours') AT TIME ZONE 'Europe/Prague'`;

/**
 * Založí uživateli ukázková data, pokud ještě žádná nedostal a nemá vlastní recepty. Idempotentní.
 * Sdílený demo účet navíc při prvním otevření po třetí ráno vrátí do výchozího stavu (bez cronu a dalšího tajemství).
 * `ref` = odkud nový uživatel přišel (?od=).
 */
export async function ensureDemoData({ id: userId, email }: { id: string; email: string }, ref: string | null = null) {
  try {
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, userId));
    if (done) {
      if (isDemoEmail(email)) await resetDemoData(userId, true);
      return;
    }
    if (ref && !isDemoEmail(email)) {
      await db()
        .insert(signupRefs)
        .values({ userId, ref })
        .onConflictDoNothing()
        .catch((error) => console.error("Původ účtu se nepodařilo zapsat", error));
    }
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId }).onConflictDoNothing().returning();
      if (!marked.length) return;
      const [own] = await tx.select({ id: recipes.id }).from(recipes).where(eq(recipes.userId, userId)).limit(1);
      if (own) return;
      await insertDemoData(tx, userId);
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}

/**
 * „Přegenerovat demo data“: smaže všechna data uživatele (recepty, historii odlehčení, spíž, nákup, nastavení)
 * a nahraje výchozí sadu znovu. Volá se jen pro demo účty (kontrola v app/actions.ts).
 * `onlyStale` = jen když jsou data z doby před poslední nocí.
 */
export async function resetDemoData(userId: string, onlyStale = false) {
  await db().transaction(async (tx) => {
    // Smazaný řádek je zároveň zámek: souběžný požadavek počká a pak už nemá co obnovovat.
    const stale = await tx
      .delete(demoSeeded)
      .where(onlyStale ? sql`${demoSeeded.userId} = ${userId} AND ${demoSeeded.seededAt} < ${lastNight}` : eq(demoSeeded.userId, userId))
      .returning();
    if (onlyStale && !stale.length) return;
    await tx.delete(recipes).where(eq(recipes.userId, userId)); // ingredience a kroky smaže ON DELETE CASCADE
    await tx.delete(lightenHistory).where(eq(lightenHistory.userId, userId));
    await tx.delete(recipeFavorites).where(eq(recipeFavorites.userId, userId));
    await tx.delete(pantryItems).where(eq(pantryItems.userId, userId));
    await tx.delete(shoppingList).where(eq(shoppingList.userId, userId));
    await tx.delete(userSettings).where(eq(userSettings.userId, userId));
    await tx.insert(demoSeeded).values({ userId });
    await insertDemoData(tx, userId);
  });
}

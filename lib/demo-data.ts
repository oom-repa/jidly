import { eq } from "drizzle-orm";
import { db } from "./db";
import { demoSeeded, pantryItems, recipeIngredients, recipes, recipeSteps, shoppingList } from "./schema";
import type { RecipeSource } from "./types";

// Ukázková data pro nového uživatele, ať po přihlášení nevidí prázdnou appku (fiktivní, česky).

type DemoRecipe = {
  title: string;
  description: string;
  servings: number;
  timeMin: number;
  kcal: number;
  source: RecipeSource;
  favorite: boolean;
  ingredients: [name: string, amount: number | null, unit: string | null][];
  steps: [text: string, timerSeconds: number | null][];
};

const DEMO_RECIPES: DemoRecipe[] = [
  {
    title: "Bramboráky podle babičky",
    description: "Křupavé bramboráky s majoránkou a česnekem.",
    servings: 4,
    timeMin: 45,
    kcal: 480,
    source: "manual",
    favorite: true,
    ingredients: [
      ["brambory", 1, "kg"],
      ["vejce", 2, "ks"],
      ["česnek", 4, "stroužky"],
      ["hladká mouka", 4, "lžíce"],
      ["majoránka", 1, "lžíce"],
      ["olej", 100, "ml"],
    ],
    steps: [
      ["Brambory oloupejte, nastrouhejte najemno a nechte okapat.", null],
      ["Přidejte vejce, prolisovaný česnek, mouku, majoránku, sůl a pepř a promíchejte.", null],
      ["Na rozpáleném oleji smažte placky z obou stran dozlatova, asi 4 minuty z každé strany.", 240],
    ],
  },
  {
    title: "Ovesná kaše s jablkem a skořicí",
    description: "Rychlá snídaně z vloček, mléka a strouhaného jablka.",
    servings: 1,
    timeMin: 10,
    kcal: 360,
    source: "generated",
    favorite: false,
    ingredients: [
      ["ovesné vločky", 50, "g"],
      ["mléko", 200, "ml"],
      ["jablka", 1, "ks"],
      ["skořice", 0.5, "lžičky"],
      ["med", 1, "lžička"],
    ],
    steps: [
      ["Vločky zalijte mlékem a za stálého míchání vařte 5 minut.", 300],
      ["Vmíchejte nastrouhané jablko a skořici.", null],
      ["Podávejte pokapané medem.", null],
    ],
  },
  {
    title: "Kuřecí stehna s mrkví z jednoho pekáče",
    description: "Pečená stehna se zeleninou, skoro bez práce.",
    servings: 4,
    timeMin: 60,
    kcal: 540,
    source: "manual",
    favorite: false,
    ingredients: [
      ["kuřecí stehna", 4, "ks"],
      ["mrkev", 4, "ks"],
      ["brambory", 600, "g"],
      ["cibule", 2, "ks"],
      ["olej", 3, "lžíce"],
      ["mletá paprika", 1, "lžíce"],
    ],
    steps: [
      ["Troubu předehřejte na 200 °C.", null],
      ["Zeleninu nakrájejte na větší kusy, promíchejte s olejem, solí a paprikou a rozložte do pekáče.", null],
      ["Navrch položte osolená stehna a pečte 50 minut dozlatova.", 3000],
    ],
  },
];

const DEMO_PANTRY = ["brambory", "vejce", "mrkev", "cibule", "kuřecí stehna", "mléko"];
const DEMO_SHOPPING = ["ovesné vločky", "jablka", "majoránka"];

/** Založí uživateli ukázková data, pokud ještě žádná nedostal a nemá vlastní recepty. Idempotentní. */
export async function ensureDemoData(userId: string) {
  try {
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, userId));
    if (done) return;
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId }).onConflictDoNothing().returning();
      if (!marked.length) return;
      const [own] = await tx.select({ id: recipes.id }).from(recipes).where(eq(recipes.userId, userId)).limit(1);
      if (own) return;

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
          })
          .returning({ id: recipes.id });
        await tx
          .insert(recipeIngredients)
          .values(r.ingredients.map(([name, amount, unit], position) => ({ recipeId: recipe.id, position, name, amount, unit })));
        await tx
          .insert(recipeSteps)
          .values(r.steps.map(([text, timerSeconds], position) => ({ recipeId: recipe.id, position, text, timerSeconds })));
      }
      await tx
        .insert(pantryItems)
        .values(DEMO_PANTRY.map((name) => ({ userId, name })))
        .onConflictDoNothing();
      await tx.insert(shoppingList).values(DEMO_SHOPPING.map((name) => ({ userId, name })));
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}

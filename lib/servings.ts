import type { Ingredient } from "./types.ts";

// Přepočet surovin na jiný počet porcí. Čisté funkce, testy v tests/servings.test.ts.

export const DEFAULT_SERVINGS = 4;
export const MAX_SERVINGS = 20;

/** Od 10 výš celá čísla (333 g), pod tím dvě desetinná místa (0,25 ks). */
function round(n: number) {
  return n >= 10 ? Math.round(n) : Math.round(n * 100) / 100;
}

/** Suroviny pro `from` porcí přepočítané na `to` porcí. Volat vždy z původních hodnot, ať se nesčítá zaokrouhlení. */
export function scaleIngredients<T extends Ingredient>(ingredients: T[], from: number, to: number): T[] {
  if (from <= 0 || to <= 0 || from === to) return ingredients;
  return ingredients.map((i) => (i.amount === null ? i : { ...i, amount: round((i.amount * to) / from) }));
}

/** Počet porcí z adresy (?porce=6); nesmysl = null. */
export function parseServings(value: string | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_SERVINGS ? n : null;
}

// Smyčka zásob: co z receptu je ve spíži (po dovaření „co došlo?“) a nákupní seznam jako text.
// Čisté funkce, testy v tests/pantry-loop.test.ts.

import { formatIngredient } from "./format.ts";
import type { Ingredient } from "./types.ts";

type PantryLike = { id: string; name: string; is_staple: boolean };

function strip(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Kořen slova: volné porovnání tvarů (brambora / brambory, vejce / vajec nechytí, to nevadí). */
function stem(w: string) {
  return w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w;
}

function sameIngredient(a: string, b: string) {
  const x = strip(a);
  const y = strip(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  return stem(x) === stem(y);
}

/**
 * Položky spíže, které recept použil (základní potraviny jako sůl nebo olej vynechá, ty běžně nedocházejí).
 * Každá položka nejvýš jednou, v pořadí ingrediencí.
 */
export function pantryItemsUsedBy<T extends PantryLike>(ingredientNames: string[], pantry: T[]): T[] {
  const used: T[] = [];
  for (const name of ingredientNames) {
    const hit = pantry.find((p) => !p.is_staple && !used.includes(p) && sameIngredient(p.name, name));
    if (hit) used.push(hit);
  }
  return used;
}

/** Nákupní seznam jako prostý text ke zkopírování (nekoupené položky). */
export function shoppingListText(items: (Ingredient & { checked: boolean })[]): string {
  const open = items.filter((i) => !i.checked);
  return ["Nákupní seznam", ...open.map((i) => `- ${formatIngredient(i)}`)].join("\n");
}

import type { Ingredient } from "@/lib/types";

function strip(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

const STOP = new Set(["na", "do", "ke", "k", "v", "ve", "s", "se", "z", "ze", "a", "i", "o", "u", "po", "pro", "podle", "chuti"]);

/** Ingredience, které se (volně, přes kořen slova) vyskytují v textu kroku. */
export function ingredientsForStep(step: string, ingredients: Ingredient[]): Ingredient[] {
  const text = strip(step);
  return ingredients.filter((ing) => {
    const words = strip(ing.name)
      .split(/[\s,()]+/)
      .filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d/.test(w));
    if (words.length === 0) return false;
    return words.some((w) => {
      const stem = w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w.slice(0, Math.max(3, w.length - 1));
      return text.includes(stem);
    });
  });
}

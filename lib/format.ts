import type { Ingredient, Recipe } from "@/lib/types";

export function formatAmount(i: Ingredient): string {
  const parts: string[] = [];
  if (i.amount !== null && i.amount !== undefined) {
    parts.push(Number.isInteger(i.amount) ? String(i.amount) : String(Math.round(i.amount * 100) / 100).replace(".", ","));
  }
  if (i.unit) parts.push(i.unit);
  return parts.join(" ");
}

export function formatIngredient(i: Ingredient): string {
  const a = formatAmount(i);
  return a ? `${a} ${i.name}` : i.name;
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function humanDuration(sec: number): string {
  if (sec % 3600 === 0) return `${sec / 3600} h`;
  if (sec % 60 === 0) return `${sec / 60} min`;
  if (sec < 60) return `${sec} s`;
  return `${Math.floor(sec / 60)} min ${sec % 60} s`;
}

export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

export const sourceLabel: Record<string, string> = {
  generated: "Ze spíže",
  lightened: "Odlehčený",
  manual: "Vlastní",
};

/** „1 porce“, „3 porce“, „6 porcí“. */
export function porce(n: number): string {
  return `${n} ${n >= 5 || n === 0 ? "porcí" : "porce"}`;
}

/** Uložený recept jako text pro „Odlehčit“ (název, porce, suroviny, postup). */
export function recipeToText(r: Pick<Recipe, "title" | "servings" | "ingredients" | "steps">): string {
  return [`${r.title} (${porce(r.servings)})`, r.ingredients.map(formatIngredient).join(", "), ...r.steps.map((s, i) => `${i + 1}. ${s.text}`)].join("\n");
}

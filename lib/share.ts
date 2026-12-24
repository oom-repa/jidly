import { formatIngredient, porce } from "./format.ts";
import { savedPercent } from "./impact.ts";
import type { Ingredient } from "./types.ts";

// Recept jako čitelný text do zprávy (WhatsApp apod.). Testy v tests/share.test.ts.

export type ShareableRecipe = {
  title: string;
  servings: number;
  /** Suroviny už přepočítané na `servings`. */
  ingredients: Ingredient[];
  steps: { text: string }[];
  time_min: number | null;
  kcal: number | null;
  /** Úspora na porci; null = recept není odlehčený. */
  savings: { original_kcal: number; saved_kcal: number } | null;
  /** Pro kolik porcí platí množství zmíněná v postupu. */
  base_servings: number;
};

export function shareText(r: ShareableRecipe): string {
  const facts = [porce(r.servings), r.time_min ? `${r.time_min} min` : null, r.kcal ? `~${r.kcal} kcal/porci` : null];
  const head = [r.title, facts.filter(Boolean).join(" · ")];
  if (r.savings && r.savings.saved_kcal > 0) {
    const percent = savedPercent(r.savings.original_kcal, r.savings.saved_kcal);
    head.push(`🥗 Odlehčeno: −${r.savings.saved_kcal} kcal na porci${percent ? ` (−${percent} %)` : ""}`);
  }
  const blocks = [head.join("\n")];
  if (r.ingredients.length) blocks.push(["Suroviny:", ...r.ingredients.map((i) => `• ${formatIngredient(i)}`)].join("\n"));
  if (r.steps.length) {
    const note = r.base_servings === r.servings ? "" : ` (množství v textu platí pro ${porce(r.base_servings)})`;
    blocks.push([`Postup${note}:`, ...r.steps.map((s, i) => `${i + 1}. ${s.text}`)].join("\n"));
  }
  if (r.kcal || r.savings) blocks.push("Kalorie jsou orientační odhad.");
  return blocks.join("\n\n");
}

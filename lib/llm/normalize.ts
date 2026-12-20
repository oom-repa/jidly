import type { LightenResponse, SuggestResponse } from "./schemas.ts";

// Úprava výstupu modelu na rozumné hodnoty (schéma pro model číselná omezení nemá).

const positive = (n: number | null | undefined) => (n && n > 0 ? Math.round(n) : null);
const nonNegative = (n: number) => Math.max(0, Math.round(n));

function steps<S extends { timer_seconds: number | null }>(list: S[]) {
  return list.map((s) => ({ ...s, timer_seconds: positive(s.timer_seconds) }));
}

/** Nejvýš 5 receptů, zaokrouhlené časy, porce a kcal. */
export function normalizeSuggest(result: SuggestResponse, servings: number): SuggestResponse {
  return {
    recipes: result.recipes.slice(0, 5).map((r) => ({
      ...r,
      servings: positive(r.servings) ?? servings,
      time_min: Math.max(1, Math.round(r.time_min)),
      kcal_per_serving: nonNegative(r.kcal_per_serving),
      steps: steps(r.steps),
    })),
  };
}

const grams = (n: number) => Math.max(0, Math.round(n));
function nutrition(n: LightenResponse["original"]["nutrition"]) {
  return { protein_g: grams(n.protein_g), fat_g: grams(n.fat_g), carbs_g: grams(n.carbs_g) };
}

/** Celková úspora = rozdíl kcal/porci, pokud ho model spočítal jinak než součet náhrad. */
export function normalizeLighten(result: LightenResponse): LightenResponse {
  const original = nonNegative(result.original.kcal_per_serving);
  const lightened = nonNegative(result.lightened.kcal_per_serving);
  const diff = original - lightened;
  return {
    ...result,
    servings: positive(result.servings) ?? 4,
    time_min: positive(result.time_min),
    original: { ...result.original, kcal_per_serving: original, nutrition: nutrition(result.original.nutrition) },
    lightened: {
      ...result.lightened,
      kcal_per_serving: lightened,
      nutrition: nutrition(result.lightened.nutrition),
      steps: steps(result.lightened.steps),
    },
    substitutions: result.substitutions.map((s) => ({ ...s, kcal_saved_per_serving: Math.round(s.kcal_saved_per_serving) })),
    total_kcal_saved_per_serving: diff > 0 ? diff : Math.max(0, Math.round(result.total_kcal_saved_per_serving)),
  };
}

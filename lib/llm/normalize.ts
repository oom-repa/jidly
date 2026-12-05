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

export function normalizeLighten(result: LightenResponse): LightenResponse {
  return {
    ...result,
    servings: positive(result.servings) ?? 4,
    time_min: positive(result.time_min),
    original: { ...result.original, kcal_per_serving: nonNegative(result.original.kcal_per_serving) },
    lightened: {
      ...result.lightened,
      kcal_per_serving: nonNegative(result.lightened.kcal_per_serving),
      steps: steps(result.lightened.steps),
    },
    substitutions: result.substitutions.map((s) => ({ ...s, kcal_saved_per_serving: Math.round(s.kcal_saved_per_serving) })),
    total_kcal_saved_per_serving: Math.round(result.total_kcal_saved_per_serving),
  };
}

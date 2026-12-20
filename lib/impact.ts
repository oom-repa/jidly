// „Malá změna, velká proměna“: co znamená úspora kalorií za delší dobu. Čisté funkce, testy v tests/impact.test.ts.

/**
 * Kolik kcal úspory odpovídá 1 kg úbytku v prvním roce. Samotný tuk má ~7 700 kcal/kg, ale s nižší váhou
 * tělo spotřebuje méně, takže skutečný úbytek je pomalejší; 11 000 dává pro 300 kcal denně ~10 kg za rok
 * (stejně jako graf v prezentaci). Orientační hodnota, ne lékařská předpověď.
 */
export const KCAL_PER_KG_FIRST_YEAR = 11_000;

/** Orientační úbytek v kg za rok při denní úspoře `kcalPerDay` (zaokrouhleno na 0,5 kg). */
export function kgPerYear(kcalPerDay: number): number {
  if (!(kcalPerDay > 0)) return 0;
  return Math.round(((kcalPerDay * 365) / KCAL_PER_KG_FIRST_YEAR) * 2) / 2;
}

/** Úspora v procentech kalorií původní porce. */
export function savedPercent(originalKcal: number, savedKcal: number): number {
  if (!(originalKcal > 0) || !(savedKcal > 0)) return 0;
  return Math.min(100, Math.round((savedKcal / originalKcal) * 100));
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} kg`;
}

type LightenedLike = { lightening: { total_kcal_saved_per_serving: number } | null };

/** Souhrn pro „Moje úspory“: počet odlehčených receptů a průměrná úspora na porci. */
export function savingsSummary(recipes: LightenedLike[]): { count: number; avgSaved: number; bestSaved: number } {
  const saved = recipes.flatMap((r) => (r.lightening ? [Math.max(0, r.lightening.total_kcal_saved_per_serving)] : []));
  if (!saved.length) return { count: 0, avgSaved: 0, bestSaved: 0 };
  return {
    count: saved.length,
    avgSaved: Math.round(saved.reduce((a, b) => a + b, 0) / saved.length),
    bestSaved: Math.max(...saved),
  };
}

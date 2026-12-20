"use client";

import { useState } from "react";
import { porce } from "@/lib/format";
import { formatKg, kgPerYear, savedPercent } from "@/lib/impact";
import type { Nutrition } from "@/lib/types";

/** „Savings Badge“: kolik kalorií odlehčení ušetří na porci a na celý recept. */
export function SavingsBadge({
  original,
  lightened,
  saved,
  servings,
}: {
  original: number;
  lightened: number;
  saved: number;
  servings: number;
}) {
  const pct = savedPercent(original, saved);
  return (
    <div className="card border-basil/30 from-basil-soft to-peach-soft bg-gradient-to-br text-center" data-testid="savings-badge">
      <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/70 px-3 py-1">
        <span aria-hidden>🏅</span>
        <span className="text-basil text-xs font-extrabold tracking-wide uppercase">Ušetříte na porci</span>
      </div>
      <p className="text-basil mt-2 text-6xl font-black leading-none" data-testid="kcal-saved">
        −{saved} kcal
      </p>
      <p className="text-ink mt-2 text-sm font-bold">
        {original} → {lightened} kcal na porci{pct > 0 && <> · o {pct} % méně</>}
      </p>
      {servings > 1 && saved > 0 && (
        <p className="text-muted text-xs">Celý recept ({porce(servings)}): −{saved * servings} kcal</p>
      )}
    </div>
  );
}

/** „Malá změna, velká proměna“: co úspora znamená za rok, když takové jídlo jíte pravidelně. */
export function ImpactCard({ savedPerServing }: { savedPerServing: number }) {
  const [perWeek, setPerWeek] = useState(3);
  if (savedPerServing <= 0) return null;
  const perDay = (savedPerServing * perWeek) / 7;
  const kg = kgPerYear(perDay);
  return (
    <div className="card" data-testid="impact-card">
      <h2 className="text-lg font-black">Malá změna, velká proměna</h2>
      <label className="mt-2 block">
        <span className="text-muted text-sm">
          Když takhle odlehčené jídlo sníte <b className="text-ink">{perWeek}× týdně</b>
        </span>
        <input
          type="range"
          min={1}
          max={7}
          value={perWeek}
          onChange={(e) => setPerWeek(Number(e.target.value))}
          className="accent-tomato mt-1 w-full"
          aria-label="Kolikrát týdně"
        />
      </label>
      <p className="mt-1">
        ušetříte za rok přibližně <b>{Math.round(savedPerServing * perWeek * 52).toLocaleString("cs-CZ")} kcal</b>. To je
        zhruba <b className="text-basil text-xl">−{formatKg(kg)}</b> za rok, bez diety a bez vzdání se oblíbeného jídla.
      </p>
      <p className="text-muted mt-2 text-xs">
        Orientační odhad, ne lékařská předpověď. Pro představu: úspora 300 kcal denně znamená za rok kolem 10 kg.
      </p>
    </div>
  );
}

const ROWS: { key: keyof Nutrition; label: string }[] = [
  { key: "protein_g", label: "Bílkoviny" },
  { key: "fat_g", label: "Tuky" },
  { key: "carbs_g", label: "Sacharidy" },
];

/** Základní nutriční analýza: původní vs. odlehčená verze na porci. */
export function NutritionTable({ original, lightened }: { original?: Nutrition | null; lightened?: Nutrition | null }) {
  if (!original || !lightened) return null;
  return (
    <table className="w-full text-sm" data-testid="nutrition-table">
      <thead>
        <tr className="text-muted border-line border-b text-left text-xs tracking-wide uppercase">
          <th className="py-2">Na porci</th>
          <th className="py-2 text-right">Původní</th>
          <th className="py-2 text-right">Odlehčená</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map(({ key, label }) => {
          const diff = lightened[key] - original[key];
          return (
            <tr key={key} className="border-line border-b last:border-0">
              <td className="py-2 font-bold">{label}</td>
              <td className="py-2 text-right">{original[key]} g</td>
              <td className="py-2 text-right font-bold">
                {lightened[key]} g{" "}
                {diff !== 0 && (
                  <span className={`text-xs ${key === "protein_g" ? (diff > 0 ? "text-basil" : "text-muted") : diff < 0 ? "text-basil" : "text-muted"}`}>
                    ({diff > 0 ? "+" : ""}
                    {diff})
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

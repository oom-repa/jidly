"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCheck, IconFeather } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { useToast } from "@/components/Toast";
import { formatIngredient } from "@/lib/format";
import type { LightenResponse } from "@/lib/llm/schemas";
import { useRepo } from "@/lib/repo/provider";
import { detectTimerSeconds } from "@/lib/timer-detect";

const EXAMPLE = `Smetanové kuřecí penne (4 porce)
500 g kuřecích prsou, 400 g penne, 250 ml 30% smetany ke šlehání, 50 g másla, 100 g parmazánu, 2 stroužky česneku, 200 g žampionů, sůl, pepř.
Těstoviny uvařte. Kuře nakrájejte a osmahněte na másle, přidejte žampiony a česnek, restujte 5 minut. Zalijte smetanou, vařte 10 minut, vmíchejte parmazán a těstoviny.`;

export function LightenView() {
  const toast = useToast();
  const { repo } = useRepo();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LightenResponse | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  async function lighten() {
    setBusy(true);
    setError(null);
    setResult(null);
    setSavedId(null);
    try {
      const res = await fetch("/api/llm/lighten", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ recipe_text: text }),
      });
      const json = (await res.json()) as (LightenResponse & { error?: undefined }) | { error: string };
      if (!res.ok || "error" in json) throw new Error(("error" in json && json.error) || "Odlehčení selhalo.");
      setResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odlehčení selhalo.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!repo || !result) return;
    const saved = await repo.saveRecipe({
      title: `${result.title} (odlehčený)`,
      description: `Odlehčená verze, ušetří ~${result.total_kcal_saved_per_serving} kcal na porci.`,
      servings: result.servings,
      time_min: result.time_min,
      kcal_estimate: result.lightened.kcal_per_serving,
      source: "lightened",
      lightening: {
        original_text: text,
        original_kcal_per_serving: result.original.kcal_per_serving,
        original_ingredients: result.original.ingredients,
        substitutions: result.substitutions,
        total_kcal_saved_per_serving: result.total_kcal_saved_per_serving,
      },
      ingredients: result.lightened.ingredients,
      steps: result.lightened.steps.map((s) => ({
        text: s.text,
        timer_seconds: s.timer_seconds ?? detectTimerSeconds(s.text),
      })),
    });
    setSavedId(saved.id);
    toast("Uloženo do kuchařky");
  }

  const tooShort = text.trim().length < 20;

  return (
    <>
      <PageHeader title="Odlehči recept" subtitle="Týž recept, méně kalorií. Zhubneš, ani si toho nevšimneš." />

      <section className="card mb-4 flex flex-col gap-3">
        <label>
          <span className="label">Vlož svůj recept</span>
          <textarea
            className="input min-h-44 resize-y"
            placeholder="Název, suroviny s množstvím a postup – volným textem…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="recipe-text"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={busy || tooShort}
            onClick={lighten}
            data-testid="lighten-button"
          >
            <IconFeather /> {busy ? "Odlehčuji…" : "Odlehčit"}
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setText(EXAMPLE)}>
            Vložit ukázku
          </button>
        </div>
      </section>

      {error && (
        <div className="bg-danger-soft text-danger mb-4 rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </div>
      )}
      {busy && <div className="card h-64 animate-pulse" aria-busy />}

      {result && (
        <section className="animate-pop flex flex-col gap-4" aria-label="Výsledek" data-testid="lighten-result">
          <div className="card bg-basil-soft border-basil/30 text-center">
            <p className="text-basil text-sm font-extrabold tracking-wide uppercase">Ušetříš na porci</p>
            <p className="text-basil text-5xl font-black" data-testid="kcal-saved">
              ~{result.total_kcal_saved_per_serving} kcal
            </p>
            <p className="text-muted mt-1 text-sm">
              {result.original.kcal_per_serving} → {result.lightened.kcal_per_serving} kcal/porci
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card">
              <h2 className="label">Původní</h2>
              <p className="mb-2 text-lg font-black">{result.title}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {result.original.ingredients.map((i, idx) => (
                  <li key={idx}>{formatIngredient(i)}</li>
                ))}
              </ul>
              <p className="text-muted mt-3 text-sm font-bold">~{result.original.kcal_per_serving} kcal/porci</p>
            </div>
            <div className="card border-basil/40">
              <h2 className="label text-basil">Odlehčená</h2>
              <p className="mb-2 text-lg font-black">{result.title}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {result.lightened.ingredients.map((i, idx) => (
                  <li key={idx}>{formatIngredient(i)}</li>
                ))}
              </ul>
              <p className="text-basil mt-3 text-sm font-bold">~{result.lightened.kcal_per_serving} kcal/porci</p>
            </div>
          </div>

          <div className="card overflow-x-auto">
            <h2 className="mb-2 text-lg font-black">Náhrady</h2>
            <SubstitutionTable rows={result.substitutions} />
          </div>

          <div className="card">
            <h2 className="mb-2 text-lg font-black">Postup odlehčené verze</h2>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
              {result.lightened.steps.map((s, idx) => (
                <li key={idx}>{s.text}</li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap gap-2">
            {savedId ? (
              <Link href={`/kucharka/${savedId}`} className="btn-secondary">
                <IconCheck width={18} height={18} /> Otevřít v kuchařce
              </Link>
            ) : (
              <button type="button" className="btn-primary" onClick={save} data-testid="save-lightened">
                Uložit do kuchařky
              </button>
            )}
          </div>
          <p className="text-muted text-center text-xs">Kalorické hodnoty jsou odhady, ne přesná nutriční data.</p>
        </section>
      )}
    </>
  );
}

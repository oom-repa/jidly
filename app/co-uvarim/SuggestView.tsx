"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Empty } from "@/components/Empty";
import { ThumbsRating } from "@/components/Feedback";
import { IconCart, IconCheck, IconFeather, IconPot } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { RecipeMeta } from "@/components/RecipeMeta";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useStoredState } from "@/hooks/useStoredState";
import { formatAmount } from "@/lib/format";
import { fetchStructured } from "@/lib/llm/client";
import { normalizeSuggest } from "@/lib/llm/normalize";
import { SuggestResponseSchema, type SuggestRequest, type SuggestedRecipe } from "@/lib/llm/schemas";
import { detectTimerSeconds } from "@/lib/timer-detect";
import type { Ingredient } from "@/lib/types";

const PREFS_KEY = "nutrimation:prefs";
type Prefs = Pick<SuggestRequest, "servings" | "max_time_min" | "meal_type" | "diet">;
const DEFAULT_PREFS: Prefs = { servings: 4, max_time_min: null, meal_type: "dinner", diet: "none" };

export function SuggestView() {
  const toast = useToast();
  const { data: pantry, loading, repo } = useLoad(async (r) => {
    await r.ensureDefaultStaples();
    return r.listPantry();
  });
  const [prefs, setPrefs] = useStoredState<Prefs>(PREFS_KEY, DEFAULT_PREFS);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<SuggestedRecipe[] | null>(null);

  const items = (pantry ?? []).filter((p) => !p.is_staple).map((p) => p.name);
  const staples = (pantry ?? []).filter((p) => p.is_staple).map((p) => p.name);

  async function suggest() {
    setBusy(true);
    setError(null);
    setRecipes(null);
    setProgress(0);
    try {
      const body: SuggestRequest = { pantry: items, staples, ...prefs };
      const result = await fetchStructured("/api/llm/suggest", body, SuggestResponseSchema, setProgress);
      setRecipes(normalizeSuggest(result, prefs.servings).recipes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Návrh receptů selhal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Co uvařím?" subtitle="Nevybíráš recept – řekneš, co máš, a já navrhnu." />

      <section className="card mb-4 flex flex-col gap-3" aria-label="Preference">
        <div className="flex items-center justify-between">
          <p className="font-bold">
            Ve spíži: <span className="text-tomato">{items.length}</span> surovin
            {staples.length > 0 && <span className="text-muted text-sm"> + {staples.length} základních</span>}
          </p>
          <Link href="/spiz" className="btn-ghost btn-sm">
            Upravit spíž
          </Link>
        </div>
        {!loading && items.length > 0 && (
          <p className="text-muted line-clamp-2 text-sm">{items.join(", ")}</p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Porce</span>
            <select
              className="input"
              value={prefs.servings}
              onChange={(e) => setPrefs({ ...prefs, servings: Number(e.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Max. čas</span>
            <select
              className="input"
              value={prefs.max_time_min ?? ""}
              onChange={(e) => setPrefs({ ...prefs, max_time_min: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Nezáleží</option>
              {[15, 20, 30, 45, 60, 90].map((n) => (
                <option key={n} value={n}>
                  do {n} min
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Typ jídla</span>
            <select
              className="input"
              value={prefs.meal_type}
              onChange={(e) => setPrefs({ ...prefs, meal_type: e.target.value as Prefs["meal_type"] })}
            >
              <option value="lunch">Oběd</option>
              <option value="dinner">Večeře</option>
              <option value="sweet">Sladké</option>
            </select>
          </label>
          <label>
            <span className="label">Dieta</span>
            <select
              className="input"
              value={prefs.diet}
              onChange={(e) => setPrefs({ ...prefs, diet: e.target.value as Prefs["diet"] })}
            >
              <option value="none">Bez omezení</option>
              <option value="vege">Vegetariánské</option>
              <option value="gluten_free">Bez lepku</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          className="btn-primary w-full text-lg"
          onClick={suggest}
          disabled={busy || loading || items.length === 0}
          data-testid="suggest-button"
        >
          <IconPot /> {busy ? (progress ? `Píšu recepty… ${progress} znaků` : "Přemýšlím…") : "Navrhni recepty"}
        </button>
        {!loading && items.length === 0 && (
          <p className="text-muted text-center text-sm">
            Nejdřív{" "}
            <Link href="/spiz" className="text-tomato font-bold underline">
              přidej suroviny do spíže
            </Link>
            .
          </p>
        )}
      </section>

      {error && (
        <div className="bg-danger-soft text-danger mb-4 rounded-2xl p-4 text-sm font-semibold" role="alert">
          {error}
        </div>
      )}

      {busy && (
        <div className="flex flex-col gap-3" aria-busy>
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-36 animate-pulse" />
          ))}
        </div>
      )}

      {recipes && recipes.length === 0 && <Empty emoji="🤷" title="Nic mě nenapadlo">Zkus přidat víc surovin.</Empty>}

      {recipes && recipes.length > 0 && (
        <section aria-label="Navržené recepty" className="flex flex-col gap-4">
          {recipes.map((r, i) => (
            <SuggestedCard
              key={i}
              recipe={r}
              onSave={async () => {
                const saved = await repo.saveRecipe({
                  title: r.title,
                  description: r.description,
                  servings: r.servings,
                  time_min: r.time_min,
                  kcal_estimate: r.kcal_per_serving,
                  source: "generated",
                  lightening: null,
                  ingredients: r.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
                  steps: r.steps.map((s) => ({
                    text: s.text,
                    timer_seconds: s.timer_seconds ?? detectTimerSeconds(s.text),
                  })),
                }).catch(() => null);
                if (!saved) {
                  toast("Uložení se nepovedlo. Recept je možná moc dlouhý, nebo máte účet plný.", "error");
                  return undefined;
                }
                toast("Uloženo do Mých receptů");
                return saved.id;
              }}
              onShop={async (missing) => {
                try {
                  await repo.addShoppingItems(missing);
                  toast(`${missing.length} položek v nákupním seznamu`);
                  return true;
                } catch {
                  toast("Přidání do nákupu se nepovedlo", "error");
                  return false;
                }
              }}
            />
          ))}
          <p className="text-muted text-center text-xs">Kalorické hodnoty jsou jen hrubé odhady.</p>
        </section>
      )}
    </>
  );
}

function SuggestedCard({
  recipe: r,
  onSave,
  onShop,
}: {
  recipe: SuggestedRecipe;
  onSave: () => Promise<string | undefined>;
  onShop: (missing: Ingredient[]) => Promise<boolean>;
}) {
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shopped, setShopped] = useState(false);
  const [open, setOpen] = useState(false);
  const missing = r.ingredients.filter((i) => !i.have);

  async function save() {
    if (savedId) return savedId;
    setSaving(true);
    try {
      const id = await onSave();
      if (id) setSavedId(id);
      return id;
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="card animate-pop flex flex-col gap-3" data-testid="recipe-card">
      <div>
        <h2 className="text-xl font-black">{r.title}</h2>
        <p className="text-muted text-sm">{r.description}</p>
      </div>
      <RecipeMeta time_min={r.time_min} servings={r.servings} kcal={r.kcal_per_serving} />

      <div>
        <p className="label">
          Ingredience{" "}
          {missing.length > 0 ? (
            <span className="text-tomato">· chybí {missing.length}</span>
          ) : (
            <span className="text-basil">· máš vše</span>
          )}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {r.ingredients.map((i, idx) => (
            <li
              key={idx}
              data-testid={i.have ? "ingredient-have" : "ingredient-missing"}
              className={`chip ${i.have ? "border-basil/40 bg-basil-soft text-basil" : "border-tomato/40 bg-tomato/10 text-tomato-dark"}`}
              title={i.have ? "Máš doma" : "Chybí"}
            >
              <span aria-hidden>{i.have ? "✓" : "✗"}</span>
              <span className="sr-only">{i.have ? "mám" : "chybí"}</span>
              {formatAmount(i)} {i.name}
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="text-tomato-dark self-start text-sm font-bold underline" onClick={() => setOpen((o) => !o)}>
        {open ? "Skrýt postup" : `Zobrazit postup (${r.steps.length} kroků)`}
      </button>
      {open && (
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          {r.steps.map((s, idx) => (
            <li key={idx}>{s.text}</li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap gap-2">
        {savedId ? (
          <Link href={`/kucharka/${savedId}`} className="btn-secondary btn-sm">
            <IconCheck width={18} height={18} /> V kuchařce
          </Link>
        ) : (
          <button
            type="button"
            className="btn-primary btn-sm"
            data-testid="save-recipe"
            disabled={saving}
            onClick={save}
          >
            Uložit do Mých receptů
          </button>
        )}
        {/* Návrh se nejdřív uloží, ať se odchodem na Odlehčit neztratí; tam se předvyplní jako recept z kuchařky. */}
        <button
          type="button"
          className="btn-secondary btn-sm"
          data-testid="lighten-suggestion"
          disabled={saving}
          onClick={async () => {
            const id = await save();
            if (id) router.push(`/odlehci?recept=${id}`);
          }}
        >
          <IconFeather width={18} height={18} /> {savedId ? "Odlehčit" : "Uložit a odlehčit"}
        </button>
        {missing.length > 0 && (
          <button
            type="button"
            className="btn-secondary btn-sm"
            data-testid="add-missing"
            disabled={shopped}
            onClick={async () => {
              setShopped(await onShop(missing.map(({ name, amount, unit }) => ({ name, amount, unit }))));
            }}
          >
            <IconCart width={18} height={18} /> {shopped ? "V nákupním seznamu" : `Chybějící do nákupu (${missing.length})`}
          </button>
        )}
      </div>

      <div className="border-line border-t pt-3">
        <ThumbsRating topic="recipe_suggestion" subject={r.title} question="Líbí se vám návrh?" reasons />
      </div>
    </article>
  );
}

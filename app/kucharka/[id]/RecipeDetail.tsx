"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddToShoppingButton } from "@/components/AddToShoppingButton";
import { Empty } from "@/components/Empty";
import { IconArrowLeft, IconFeather, IconHeart, IconPot, IconTimer, IconTrash } from "@/components/Icons";
import { RecipeMeta } from "@/components/RecipeMeta";
import { ImpactCard, NutritionTable, SavingsBadge } from "@/components/Savings";
import { ServingsStepper } from "@/components/ServingsStepper";
import { PublicLinkButton } from "@/components/PublicLinkButton";
import { ShareButton } from "@/components/ShareButton";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { formatIngredient, humanDuration, sourceLabel } from "@/lib/format";
import { scaleIngredients } from "@/lib/servings";

export function RecipeDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data: recipe, loading, reload, repo } = useLoad((r) => r.getRecipe(id), [id]);
  const [chosen, setChosen] = useState<number | null>(null);

  if (loading) return <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>;
  if (!recipe)
    return (
      <Empty emoji="🫥" title="Recept nenalezen">
        <Link href="/kucharka" className="text-tomato font-bold underline">
          Zpět na Moje recepty
        </Link>
      </Empty>
    );

  const own = recipe.user_id !== null;
  const servings = chosen ?? recipe.servings;
  const ingredients = scaleIngredients(recipe.ingredients, recipe.servings, servings);

  const kcal = recipe.kcal_estimate;
  const saved = recipe.lightening?.total_kcal_saved_per_serving ?? 0;
  const originalKcal = recipe.lightening?.original_kcal_per_serving ?? (kcal ?? 0) + saved;

  return (
    <article className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link href="/kucharka" className="btn-ghost btn-sm -ml-3">
          <IconArrowLeft width={18} height={18} /> Moje recepty
        </Link>
        <div className="flex items-center gap-1">
          <ShareButton
            className="btn-ghost btn-sm"
            recipe={{
              title: recipe.title,
              servings,
              ingredients,
              steps: recipe.steps,
              time_min: recipe.time_min,
              kcal,
              savings: recipe.lightening ? { original_kcal: originalKcal, saved_kcal: saved } : null,
              base_servings: recipe.lightening?.base_servings ?? recipe.servings,
            }}
          />
          <button
            type="button"
            aria-label={recipe.is_favorite ? "Odebrat z oblíbených" : "Přidat do oblíbených"}
            aria-pressed={recipe.is_favorite}
            className={`rounded-full p-2 ${recipe.is_favorite ? "text-tomato" : "text-muted"}`}
            onClick={async () => {
              await repo?.setFavorite(recipe.id, !recipe.is_favorite);
              await reload();
            }}
          >
            <IconHeart filled={recipe.is_favorite} />
          </button>
          {own && (
            <button
              type="button"
              aria-label="Smazat recept"
              className="text-muted hover:text-danger rounded-full p-2"
              onClick={async () => {
                if (!confirm("Smazat recept?")) return;
                await repo?.deleteRecipe(recipe.id);
                toast("Recept smazán");
                router.replace("/kucharka");
              }}
            >
              <IconTrash />
            </button>
          )}
        </div>
      </div>

      <header>
        <span className="bg-surface-2 text-muted rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase">
          {sourceLabel[recipe.source]}
        </span>
        {!recipe.lightening && (
          <span className="border-line text-muted ml-2 rounded-full border px-2 py-0.5 text-[11px] font-extrabold uppercase" data-testid="not-lightened">
            Neodlehčený
          </span>
        )}
        <h1 className="h1 mt-2">{recipe.title}</h1>
        {recipe.description && <p className="text-muted mt-1">{recipe.description}</p>}
        <div className="mt-2">
          <RecipeMeta time_min={recipe.time_min} servings={servings} kcal={recipe.kcal_estimate} size="lg" />
        </div>
      </header>

      {recipe.lightening && (
        <>
          <SavingsBadge
            original={originalKcal}
            lightened={kcal ?? 0}
            saved={saved}
            servings={servings}
          />
          <section className="card overflow-x-auto">
            <h2 className="mb-2 text-lg font-black">Co jsme vyměnili</h2>
            <SubstitutionTable rows={recipe.lightening.substitutions} />
            {recipe.lightening.lightened_nutrition && (
              <div className="mt-4">
                <h3 className="font-black">Nutriční hodnoty</h3>
                <NutritionTable original={recipe.lightening.original_nutrition} lightened={recipe.lightening.lightened_nutrition} />
              </div>
            )}
            <details className="mt-3">
              <summary className="text-muted cursor-pointer text-sm font-bold">Původní recept</summary>
              {recipe.lightening.original_estimated && (
                <p className="text-muted mt-2 text-xs font-bold">Odhad běžné receptury, ne váš recept.</p>
              )}
              {recipe.lightening.source_url && (
                <a href={recipe.lightening.source_url} target="_blank" rel="noreferrer" className="text-tomato mt-2 block text-sm underline">
                  {recipe.lightening.source_url}
                </a>
              )}
              {recipe.lightening.original_ingredients.length > 0 && (
                <ul className="text-muted mt-2 text-sm">
                  {scaleIngredients(recipe.lightening.original_ingredients, recipe.servings, servings).map((i, idx) => (
                    <li key={idx}>{formatIngredient(i)}</li>
                  ))}
                </ul>
              )}
              {recipe.lightening.input_kind !== "url" && recipe.lightening.input_kind !== "photo" && (
                <pre className="text-muted mt-2 text-xs whitespace-pre-wrap">{recipe.lightening.original_text}</pre>
              )}
            </details>
            <p className="text-muted mt-2 text-xs">Kalorie a živiny jsou odhady.</p>
          </section>
          <ImpactCard savedPerServing={recipe.lightening.total_kcal_saved_per_serving} />
        </>
      )}

      {!recipe.lightening && (
        <div>
          <Link href={`/odlehci?recept=${recipe.id}`} className="btn-primary w-full" data-testid="lighten-recipe">
            <IconFeather /> Odlehčit
          </Link>
          <p className="text-muted mt-2 text-center text-xs">Uvidíte porovnání surovin a kolik kalorií ušetříte.</p>
        </div>
      )}

      <Link href={`/varit/${recipe.id}${servings === recipe.servings ? "" : `?porce=${servings}`}`} className="btn-secondary w-full" data-testid="cook-button">
        <IconPot /> Vařit krok po kroku nahlas
      </Link>

      <PublicLinkButton className="btn-ghost btn-sm w-full" />

      <ServingsStepper value={servings} base={recipe.lightening?.base_servings ?? recipe.servings} onChange={setChosen} />

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-black">Ingredience</h2>
          <AddToShoppingButton ingredients={ingredients} servings={servings} label="Do nákupu" className="btn-ghost btn-sm" />
        </div>
        <ul className="flex flex-col gap-1">
          {ingredients.map((i, idx) => (
            <li key={idx} className="border-line flex items-baseline gap-2 border-b py-1.5 last:border-0">
              <span className="text-tomato" aria-hidden>
                •
              </span>
              {formatIngredient(i)}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-black">Postup</h2>
        <ol className="flex flex-col gap-3">
          {recipe.steps.map((s, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="bg-tomato flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black text-white">
                {idx + 1}
              </span>
              <div>
                <p>{s.text}</p>
                {s.timer_seconds && (
                  <span className="text-muted mt-1 inline-flex items-center gap-1 text-xs font-bold">
                    <IconTimer width={14} height={14} /> časovač {humanDuration(s.timer_seconds)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

    </article>
  );
}

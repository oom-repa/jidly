"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Empty } from "@/components/Empty";
import { IconArrowLeft, IconCart, IconHeart, IconPot, IconTimer, IconTrash } from "@/components/Icons";
import { RecipeMeta } from "@/components/RecipeMeta";
import { SubstitutionTable } from "@/components/SubstitutionTable";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { formatIngredient, humanDuration, sourceLabel } from "@/lib/format";

export function RecipeDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data: recipe, loading, reload, repo } = useLoad((r) => r.getRecipe(id), [id]);

  if (loading) return <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>;
  if (!recipe)
    return (
      <Empty emoji="🫥" title="Recept nenalezen">
        <Link href="/kucharka" className="text-tomato font-bold underline">
          Zpět do kuchařky
        </Link>
      </Empty>
    );

  const own = recipe.user_id !== null;

  return (
    <article className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link href="/kucharka" className="btn-ghost btn-sm -ml-3">
          <IconArrowLeft width={18} height={18} /> Kuchařka
        </Link>
        <div className="flex items-center gap-1">
          {own && (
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
          )}
          {own && (
            <button
              type="button"
              aria-label="Smazat recept"
              className="text-muted hover:text-danger rounded-full p-2"
              onClick={async () => {
                if (!confirm("Smazat recept z kuchařky?")) return;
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
        <h1 className="h1 mt-2">{recipe.title}</h1>
        {recipe.description && <p className="text-muted mt-1">{recipe.description}</p>}
        <div className="mt-2">
          <RecipeMeta time_min={recipe.time_min} servings={recipe.servings} kcal={recipe.kcal_estimate} size="lg" />
        </div>
      </header>

      <Link href={`/varit/${recipe.id}`} className="btn-primary w-full text-lg" data-testid="cook-button">
        <IconPot /> Vařit (hands-free)
      </Link>

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-black">Ingredience</h2>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={async () => {
              await repo?.addShoppingItems(recipe.ingredients.map((i) => i.name));
              toast("Ingredience v nákupním seznamu");
            }}
          >
            <IconCart width={18} height={18} /> Do nákupu
          </button>
        </div>
        <ul className="flex flex-col gap-1">
          {recipe.ingredients.map((i, idx) => (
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

      {recipe.lightening && (
        <section className="card overflow-x-auto">
          <h2 className="mb-1 text-lg font-black">Odlehčení</h2>
          <p className="text-basil mb-3 font-bold">
            Ušetří ~{recipe.lightening.total_kcal_saved_per_serving} kcal na porci
            {recipe.lightening.original_kcal_per_serving !== null &&
              ` (${recipe.lightening.original_kcal_per_serving} → ${recipe.kcal_estimate ?? "?"} kcal)`}
          </p>
          <SubstitutionTable rows={recipe.lightening.substitutions} />
          <details className="mt-3">
            <summary className="text-muted cursor-pointer text-sm font-bold">Původní recept</summary>
            <pre className="text-muted mt-2 text-xs whitespace-pre-wrap">{recipe.lightening.original_text}</pre>
          </details>
          <p className="text-muted mt-2 text-xs">Kalorické hodnoty jsou odhady.</p>
        </section>
      )}
    </article>
  );
}

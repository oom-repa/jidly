"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Empty } from "@/components/Empty";
import { IconHeart, IconPlus } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { RecipeMeta } from "@/components/RecipeMeta";
import { useLoad } from "@/hooks/useLoad";
import { sourceLabel } from "@/lib/format";
import { useRepo } from "@/lib/repo/provider";

function strip(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function CookbookView({ initialLightened = false }: { initialLightened?: boolean }) {
  const { signOut, user } = useRepo();
  const { data: recipes, loading, reload, repo } = useLoad((r) => r.listRecipes());
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyLight, setOnlyLight] = useState(initialLightened);

  const filtered = useMemo(() => {
    const list = recipes ?? [];
    const query = strip(q.trim());
    return list.filter((r) => {
      if (onlyFav && !r.is_favorite) return false;
      if (onlyLight && r.source !== "lightened") return false;
      if (!query) return true;
      return strip(r.title).includes(query) || r.ingredients.some((i) => strip(i.name).includes(query));
    });
  }, [recipes, q, onlyFav, onlyLight]);

  return (
    <>
      <PageHeader
        title="Moje recepty"
        subtitle={user?.email ?? "Uložené recepty"}
        action={
          <div className="flex items-center gap-1">
            <Link href="/kucharka/novy" className="btn-primary btn-sm" aria-label="Nový recept">
              <IconPlus width={18} height={18} /> Nový
            </Link>
            {user?.email && (
              <button type="button" className="btn-ghost btn-sm" onClick={signOut}>
                Odhlásit
              </button>
            )}
          </div>
        }
      />

      <div className="mb-4 flex gap-2">
        <input
          type="search"
          className="input"
          placeholder="Hledat recept nebo surovinu…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Hledat"
        />
        <button
          type="button"
          aria-pressed={onlyFav}
          aria-label="Jen oblíbené"
          className={`btn-secondary px-4 ${onlyFav ? "border-tomato text-tomato" : ""}`}
          onClick={() => setOnlyFav((v) => !v)}
        >
          <IconHeart filled={onlyFav} />
        </button>
      </div>
      <div className="-mt-2 mb-4">
        <button
          type="button"
          aria-pressed={onlyLight}
          className={`chip ${onlyLight ? "border-basil text-basil" : "text-muted"}`}
          onClick={() => setOnlyLight((v) => !v)}
          data-testid="filter-lightened"
        >
          🏅 Jen odlehčené
        </button>
      </div>

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>
      ) : filtered.length === 0 ? (
        <Empty emoji="📖" title={recipes?.length ? "Nic nenalezeno" : "Zatím žádné recepty"}>
          <Link href="/odlehci" className="text-tomato font-bold underline">Odlehčete</Link> svůj oblíbený recept a uložte ho, nebo{" "}
          <Link href="/kucharka/novy" className="text-tomato font-bold underline">založte vlastní</Link>.
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3" data-testid="cookbook-list">
          {filtered.map((r) => (
            <li key={r.id} className="card flex items-start gap-3" data-testid="cookbook-item">
              <Link href={`/kucharka/${r.id}`} className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-black">{r.title}</h2>
                  <span className="bg-surface-2 text-muted rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase">
                    {sourceLabel[r.source]}
                  </span>
                </div>
                <RecipeMeta time_min={r.time_min} servings={r.servings} kcal={r.kcal_estimate} />
                {r.lightening && r.lightening.total_kcal_saved_per_serving > 0 && (
                  <p className="text-basil mt-1 text-sm font-extrabold">🏅 −{r.lightening.total_kcal_saved_per_serving} kcal na porci</p>
                )}
              </Link>
              <div className="flex flex-col items-end gap-2">
                <button
                  type="button"
                  aria-label={r.is_favorite ? "Odebrat z oblíbených" : "Přidat do oblíbených"}
                  aria-pressed={r.is_favorite}
                  className={`rounded-full p-2 ${r.is_favorite ? "text-tomato" : "text-muted hover:text-tomato"}`}
                  onClick={async () => {
                    await repo?.setFavorite(r.id, !r.is_favorite);
                    await reload();
                  }}
                >
                  <IconHeart filled={r.is_favorite} />
                </button>
                <Link href={`/varit/${r.id}`} className="btn-primary btn-sm">
                  Vařit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

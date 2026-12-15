"use client";

import { useMemo, useState } from "react";
import { useLoad } from "@/hooks/useLoad";
import { pantryItemsUsedBy } from "@/lib/pantry-loop";

/** Po dovaření: „Co došlo?“ – suroviny ze spíže, které recept použil; zaškrtnuté se ze spíže odeberou. */
export function UsedUpPanel({ ingredientNames }: { ingredientNames: string[] }) {
  const { data: pantry, repo } = useLoad((r) => r.listPantry());
  const used = useMemo(() => pantryItemsUsedBy(ingredientNames, pantry ?? []), [ingredientNames, pantry]);
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!pantry || used.length === 0) return null;
  if (result) {
    return (
      <p className="bg-bg/10 mx-auto mt-6 max-w-md rounded-3xl p-4 font-bold" data-testid="used-up-done">
        {result}
      </p>
    );
  }

  async function consume(toShopping: boolean) {
    setPending(true);
    await repo.consumePantryItems(picked, toShopping);
    setResult(toShopping ? "Odebráno ze spíže a přidáno do nákupního seznamu." : "Odebráno ze spíže.");
  }

  return (
    <div className="bg-bg/10 mx-auto mt-6 max-w-md rounded-3xl p-4 text-left" data-testid="used-up">
      <p className="text-lg font-black">Co došlo?</p>
      <p className="mb-2 text-sm opacity-80">Zaškrtněte, co už doma nemáte. Spíž pak bude odpovídat skutečnosti.</p>
      <ul className="flex flex-col gap-1">
        {used.map((p) => (
          <li key={p.id}>
            <label className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-lg font-bold">
              <input
                type="checkbox"
                className="h-6 w-6 accent-[var(--butter)]"
                checked={picked.includes(p.id)}
                onChange={(e) => setPicked((cur) => (e.target.checked ? [...cur, p.id] : cur.filter((id) => id !== p.id)))}
              />
              {p.name}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary btn-sm" disabled={!picked.length || pending} onClick={() => consume(true)}>
          Odebrat a dát do nákupu
        </button>
        <button
          type="button"
          className="btn-sm text-bg rounded-full border-2 border-current px-4 py-2 font-bold disabled:opacity-40"
          disabled={!picked.length || pending}
          onClick={() => consume(false)}
        >
          Jen odebrat
        </button>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Empty } from "@/components/Empty";
import { IconCheck, IconPlus, IconX } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { defaultStaples, normalizeName } from "@/lib/repo/catalog";
import type { CatalogItem, PantryItem } from "@/lib/types";
import { IngredientInput } from "@/components/IngredientInput";

export function PantryView() {
  const toast = useToast();
  const { data, loading, error, reload, repo } = useLoad(async (r) => {
    await r.ensureDefaultStaples();
    const [pantry, catalog] = await Promise.all([r.listPantry(), r.listCatalog()]);
    return { pantry, catalog };
  });
  const [staplesOpen, setStaplesOpen] = useState(false);

  const pantry = useMemo(() => data?.pantry ?? [], [data]);
  const catalog = useMemo(() => data?.catalog ?? [], [data]);
  const items = useMemo(() => pantry.filter((p) => !p.is_staple), [pantry]);
  const staples = useMemo(() => pantry.filter((p) => p.is_staple), [pantry]);

  const staplesCatalog = useMemo<CatalogItem[]>(() => {
    const names = new Set(catalog.filter((c) => c.is_staple_default).map((c) => c.name));
    defaultStaples.forEach((s) => names.add(s));
    staples.forEach((s) => names.add(s.name));
    return [...names].map(
      (n) => catalog.find((c) => c.name === n) ?? { name: n, category: "Základní", is_staple_default: true },
    );
  }, [catalog, staples]);

  async function add(name: string) {
    if (!repo) return;
    const norm = normalizeName(name);
    if (!norm) return;
    if (pantry.some((p) => normalizeName(p.name) === norm)) {
      toast(`„${norm}“ už ve spíži máte.`);
      return;
    }
    try {
      await repo.addPantryItem(norm, false);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Chyba", "error");
    }
  }

  async function remove(item: PantryItem) {
    if (!repo) return;
    await repo.removePantryItem(item.id);
    await reload();
  }

  async function toggleStaple(name: string, on: boolean) {
    if (!repo) return;
    const existing = pantry.find((p) => normalizeName(p.name) === normalizeName(name));
    if (on) await repo.addPantryItem(name, true);
    else if (existing) await repo.removePantryItem(existing.id);
    await reload();
  }

  const grouped = useMemo(() => {
    const byCat = new Map<string, PantryItem[]>();
    for (const it of items) {
      const cat = catalog.find((c) => c.name === it.name)?.category ?? "Ostatní";
      byCat.set(cat, [...(byCat.get(cat) ?? []), it]);
    }
    return [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0], "cs"));
  }, [items, catalog]);

  return (
    <>
      <PageHeader title="Spíž" subtitle="Co máš doma? Z toho ti navrhnu, co uvařit." />

      <section className="card mb-4" aria-label="Přidat surovinu">
        <IngredientInput catalog={catalog} exclude={pantry.map((p) => p.name)} onAdd={add} />
      </section>

      {error && (
        <p className="text-danger mb-3 text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám spíž…</p>
      ) : items.length === 0 ? (
        <Empty emoji="🧺" title="Spíž je prázdná">
          Přidej pár surovin nahoře – třeba <em>cibule</em>, <em>vejce</em>, <em>rýže</em>.
        </Empty>
      ) : (
        <section aria-label="Suroviny ve spíži" className="flex flex-col gap-4">
          {grouped.map(([cat, list]) => (
            <div key={cat}>
              <h2 className="label">{cat}</h2>
              <ul className="flex flex-wrap gap-2">
                {list.map((it) => (
                  <li key={it.id} className="chip animate-pop" data-testid="pantry-item">
                    {it.name}
                    <button
                      type="button"
                      aria-label={`Odebrat ${it.name}`}
                      onClick={() => remove(it)}
                      className="text-muted hover:text-danger -mr-1 rounded-full p-0.5"
                    >
                      <IconX width={16} height={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="card mt-6" aria-label="Základní potraviny">
        <button
          type="button"
          className="flex w-full items-center justify-between text-left"
          onClick={() => setStaplesOpen((o) => !o)}
          aria-expanded={staplesOpen}
        >
          <div>
            <h2 className="text-lg font-black">Základní potraviny</h2>
            <p className="text-muted text-sm">
              {staples.length} zapnuto · přidávají se do dotazů automaticky
            </p>
          </div>
          <span className="text-tomato text-2xl" aria-hidden>
            {staplesOpen ? "−" : "+"}
          </span>
        </button>
        {staplesOpen && (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {staplesCatalog.map((c) => {
              const on = staples.some((s) => normalizeName(s.name) === normalizeName(c.name));
              return (
                <li key={c.name}>
                  <label
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-bold ${
                      on ? "border-basil bg-basil-soft" : "border-line"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      onChange={(e) => toggleStaple(c.name, e.target.checked)}
                    />
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md ${on ? "bg-basil text-white" : "bg-surface-2"}`}
                      aria-hidden
                    >
                      {on && <IconCheck width={14} height={14} strokeWidth={3} />}
                    </span>
                    {c.name}
                  </label>
                </li>
              );
            })}
            <li>
              <StapleAdder onAdd={(n) => toggleStaple(n, true)} />
            </li>
          </ul>
        )}
      </section>
    </>
  );
}

function StapleAdder({ onAdd }: { onAdd: (name: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      className="flex gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) {
          onAdd(v.trim());
          setV("");
        }
      }}
    >
      <input
        className="input py-2 text-sm"
        placeholder="Další základní…"
        value={v}
        onChange={(e) => setV(e.target.value)}
        aria-label="Přidat základní potravinu"
      />
      <button className="btn-secondary btn-sm px-3" aria-label="Přidat">
        <IconPlus width={18} height={18} />
      </button>
    </form>
  );
}

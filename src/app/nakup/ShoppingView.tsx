"use client";

import { useState, type FormEvent } from "react";
import { Empty } from "@/components/Empty";
import { IconCheck, IconPlus, IconX } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useLoad } from "@/hooks/useLoad";

export function ShoppingView() {
  const { data: items, loading, reload, repo } = useLoad((r) => r.listShopping());
  const [v, setV] = useState("");
  const list = items ?? [];
  const open = list.filter((i) => !i.checked);
  const done = list.filter((i) => i.checked);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!repo || !v.trim()) return;
    await repo.addShoppingItems([v]);
    setV("");
    await reload();
  }

  return (
    <>
      <PageHeader
        title="Nákupní seznam"
        subtitle={open.length ? `${open.length} k nákupu` : "Vše nakoupeno"}
        action={
          done.length > 0 ? (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={async () => {
                await repo?.clearCheckedShopping();
                await reload();
              }}
            >
              Smazat koupené
            </button>
          ) : undefined
        }
      />

      <form onSubmit={add} className="mb-4 flex gap-2">
        <input
          className="input"
          placeholder="Přidat položku…"
          value={v}
          onChange={(e) => setV(e.target.value)}
          aria-label="Nová položka"
        />
        <button className="btn-primary px-4" aria-label="Přidat" disabled={!v.trim()}>
          <IconPlus />
        </button>
      </form>

      {loading ? (
        <p className="text-muted animate-pulse p-4 text-center">Načítám…</p>
      ) : list.length === 0 ? (
        <Empty emoji="🛒" title="Seznam je prázdný">
          Chybějící ingredience z navržených receptů sem skočí jedním klikem.
        </Empty>
      ) : (
        <ul className="card flex flex-col divide-y divide-line p-0" data-testid="shopping-list">
          {[...open, ...done].map((it) => (
            <li key={it.id} className="flex items-center gap-3 px-4 py-2.5" data-testid="shopping-item">
              <button
                type="button"
                role="checkbox"
                aria-checked={it.checked}
                aria-label={it.name}
                onClick={async () => {
                  await repo?.setShoppingChecked(it.id, !it.checked);
                  await reload();
                }}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${
                  it.checked ? "border-basil bg-basil text-white" : "border-line"
                }`}
              >
                {it.checked && <IconCheck width={16} height={16} strokeWidth={3} />}
              </button>
              <span className={`flex-1 font-semibold ${it.checked ? "text-muted line-through" : ""}`}>{it.name}</span>
              <button
                type="button"
                aria-label={`Odebrat ${it.name}`}
                className="text-muted hover:text-danger p-1"
                onClick={async () => {
                  await repo?.removeShoppingItem(it.id);
                  await reload();
                }}
              >
                <IconX width={18} height={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

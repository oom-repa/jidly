"use client";

import { useState, type FormEvent } from "react";
import { Empty } from "@/components/Empty";
import { IconCheck, IconPlus, IconTrash, IconX } from "@/components/Icons";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/Toast";
import { useLoad } from "@/hooks/useLoad";
import { formatAmount } from "@/lib/format";
import { shoppingListText } from "@/lib/pantry-loop";

export function ShoppingView() {
  const { data: items, loading, reload, repo } = useLoad((r) => r.listShopping());
  const [v, setV] = useState("");
  const toast = useToast();
  const list = items ?? [];
  const open = list.filter((i) => !i.checked);
  const done = list.filter((i) => i.checked);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!v.trim()) return;
    try {
      await repo.addShoppingItems([{ name: v, amount: null, unit: null }]);
      setV("");
    } catch {
      toast("Přidání se nepovedlo. Položka je moc dlouhá, nebo je seznam plný.", "error");
    }
    await reload();
  }

  async function clearAll() {
    if (!confirm("Smazat celý nákupní seznam? Nejde to vrátit.")) return;
    try {
      await repo.clearShopping();
      toast("Nákupní seznam je prázdný");
    } catch {
      toast("Smazání se nepovedlo", "error");
    }
    await reload();
  }

  return (
    <>
      <PageHeader
        title="Nákupní seznam"
        subtitle={open.length ? `${open.length} k nákupu` : "Vše nakoupeno"}
        action={
          open.length > 0 ? (
            <button
              type="button"
              className="btn-ghost btn-sm"
              data-testid="copy-shopping"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shoppingListText(list));
                  toast("Seznam je zkopírovaný, můžete ho vložit do zprávy nebo e-shopu.");
                } catch {
                  toast("Kopírování se nepovedlo", "error");
                }
              }}
            >
              Zkopírovat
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
          maxLength={200}
          aria-label="Nová položka"
        />
        <button className="btn-primary px-4" aria-label="Přidat" disabled={!v.trim()}>
          <IconPlus />
        </button>
      </form>

      {done.length > 0 && (
        <div className="card bg-basil-soft border-basil/30 mb-4 flex flex-wrap items-center gap-2" data-testid="bought-panel">
          <p className="flex-1 font-bold">
            Koupeno {done.length} {done.length === 1 ? "položka" : done.length < 5 ? "položky" : "položek"}
          </p>
          <button
            type="button"
            className="btn-primary btn-sm"
            data-testid="move-to-pantry"
            onClick={async () => {
              const n = await repo.moveCheckedToPantry();
              toast(`Do spíže přidáno: ${n}`);
              await reload();
            }}
          >
            Do spíže
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={async () => {
              await repo.clearCheckedShopping();
              await reload();
            }}
          >
            Jen smazat
          </button>
        </div>
      )}

      {list.length > 0 && (
        <div className="mb-2 flex justify-end">
          <button type="button" className="btn-ghost btn-sm text-danger" onClick={clearAll} data-testid="clear-shopping">
            <IconTrash width={18} height={18} /> Smazat vše
          </button>
        </div>
      )}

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
              {formatAmount(it) && (
                <span className={`text-sm font-bold whitespace-nowrap ${it.checked ? "text-muted line-through" : "text-muted"}`} data-testid="shopping-amount">
                  {formatAmount(it)}
                </span>
              )}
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

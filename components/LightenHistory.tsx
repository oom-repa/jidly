"use client";

import { useState } from "react";
import { IconX } from "@/components/Icons";
import type { HistoryItem } from "@/lib/history";

const PREVIEW = 5;
const day = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", year: "numeric" });

export function LightenHistory({
  items,
  disabled,
  onOpen,
  onRemove,
}: {
  items: HistoryItem[];
  disabled: boolean;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  return (
    <section className="mt-6" aria-label="Historie" data-testid="lighten-history">
      <h2 className="mb-2 text-lg font-black">Historie</h2>
      <ul className="card divide-line flex flex-col divide-y p-0">
        {(all ? items : items.slice(0, PREVIEW)).map((it) => (
          <li key={it.id} className="flex items-center gap-2 pr-3" data-testid="history-item">
            <button type="button" className="min-w-0 flex-1 px-4 py-3 text-left disabled:opacity-50" disabled={disabled} onClick={() => onOpen(it.id)}>
              <span className="block truncate font-bold">{it.title}</span>
              <span className="text-muted block text-xs">
                {day(it.created_at)} · <span className="text-basil font-bold">−{it.kcal_saved} kcal</span> na porci
                {it.recipe_id && " · uloženo"}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Smazat z historie: ${it.title}`}
              className="text-muted hover:text-danger p-2"
              onClick={() => onRemove(it.id)}
            >
              <IconX width={18} height={18} />
            </button>
          </li>
        ))}
      </ul>
      {items.length > PREVIEW && !all && (
        <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => setAll(true)}>
          Zobrazit všech {items.length}
        </button>
      )}
    </section>
  );
}

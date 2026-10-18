"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { normalizeName } from "@/lib/repo/catalog";
import type { CatalogItem } from "@/lib/types";
import { IconPlus } from "./Icons";

type Props = {
  catalog: CatalogItem[];
  exclude?: string[];
  onAdd: (name: string) => void | Promise<void>;
  placeholder?: string;
  autoFocus?: boolean;
};

function strip(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Rychlé přidávání s našeptávačem nad katalogem (bez diakritiky, prefix > obsahuje). */
export function IngredientInput({ catalog, exclude = [], onAdd, placeholder, autoFocus }: Props) {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const excluded = useMemo(() => new Set(exclude.map(normalizeName)), [exclude]);

  const suggestions = useMemo(() => {
    const q = strip(value.trim());
    if (!q) return [];
    const pool = catalog.filter((c) => !excluded.has(normalizeName(c.name)));
    const starts = pool.filter((c) => strip(c.name).startsWith(q));
    const words = pool.filter((c) => !starts.includes(c) && strip(c.name).split(/\s+/).some((w) => w.startsWith(q)));
    const contains = pool.filter((c) => !starts.includes(c) && !words.includes(c) && strip(c.name).includes(q));
    return [...starts, ...words, ...contains].slice(0, 8);
  }, [value, catalog, excluded]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function commit(name: string) {
    const n = name.trim();
    if (!n) return;
    await onAdd(n);
    setValue("");
    setOpen(false);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const exact = suggestions.find((s) => strip(s.name) === strip(value.trim()));
      if (exact) void commit(exact.name);
      else if (open && suggestions[activeIdx] && active > 0) void commit(suggestions[activeIdx].name);
      else void commit(value);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && suggestions.length > 0;
  const activeIdx = Math.min(active, Math.max(0, suggestions.length - 1));

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex gap-2">
        <input
          className="input"
          role="combobox"
          aria-expanded={showList}
          aria-controls="ingredient-suggestions"
          aria-autocomplete="list"
          aria-label="Název suroviny"
          placeholder={placeholder ?? "Přidat surovinu… (např. cibule)"}
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCapitalize="off"
          enterKeyHint="done"
          onChange={(e) => {
            setValue(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        <button
          type="button"
          className="btn-primary px-4"
          aria-label="Přidat"
          disabled={!value.trim()}
          onClick={() => commit(value)}
        >
          <IconPlus />
        </button>
      </div>
      {showList && (
        <ul
          id="ingredient-suggestions"
          role="listbox"
          className="border-line bg-surface absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-2xl border shadow-xl"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.name}
              role="option"
              aria-selected={i === activeIdx}
              className={`flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm ${
                i === activeIdx ? "bg-surface-2" : ""
              }`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                void commit(s.name);
              }}
            >
              <span className="font-bold">{s.name}</span>
              <span className="text-muted text-xs">{s.category}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

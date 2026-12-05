import catalogJson from "../data/ingredients.json" with { type: "json" };
import type { CatalogItem } from "./types.ts";

/** Katalog běžných surovin pro našeptávač (data/ingredients.json). */
export const catalog: CatalogItem[] = (catalogJson as { name: string; category: string; staple?: boolean }[]).map((i) => ({
  name: i.name,
  category: i.category,
  is_staple_default: Boolean(i.staple),
}));

/** Výchozí základní potraviny (sůl, pepř…), zapnuté při prvním použití spíže. */
export const defaultStaples = catalog.filter((c) => c.is_staple_default).map((c) => c.name);

export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

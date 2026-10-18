import catalogJson from "@/data/ingredients.json";
import type { CatalogItem } from "@/lib/types";

/** Katalog surovin ze seedu (stejná data jako supabase/seed.sql). */
export const bundledCatalog: CatalogItem[] = (
  catalogJson as { name: string; category: string; staple?: boolean }[]
).map((i) => ({ name: i.name, category: i.category, is_staple_default: Boolean(i.staple) }));

export const defaultStaples = bundledCatalog.filter((c) => c.is_staple_default).map((c) => c.name);

export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

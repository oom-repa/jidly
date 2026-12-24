import type { Ingredient } from "./types.ts";

// Sloučení nových surovin s nákupním seznamem. Čistá funkce, testy v tests/shopping.test.ts.

type Row = Ingredient & { id: string; checked: boolean };
export type ShoppingChanges = { insert: Ingredient[]; update: Row[] };

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
const add = (a: number, b: number) => Math.round((a + b) * 100) / 100;

/**
 * Stejná surovina se stejnou jednotkou se sečte, s jinou jednotkou je zvlášť.
 * Položka bez množství se k existující nepřidává a naopak množství převezme.
 * Už koupená (odškrtnutá) položka se vrátí mezi nekoupené jen s novým množstvím.
 */
export function mergeShopping(current: Row[], added: Ingredient[]): ShoppingChanges {
  type Entry = Ingredient & { row?: Row; checked: boolean; changed: boolean };
  const entries: Entry[] = current.map((row) => ({ name: norm(row.name), amount: row.amount, unit: row.unit, row, checked: row.checked, changed: false }));

  for (const item of added) {
    const name = norm(item.name);
    if (!name) continue;
    const amount = item.amount;
    const unit = amount === null ? null : norm(item.unit ?? "") || null;
    const same = entries.filter((e) => e.name === name);
    const open = same.filter((e) => !e.checked);
    const sameUnit = (e: Entry) => e.amount !== null && norm(e.unit ?? "") === (unit ?? "");
    const hit =
      amount === null
        ? (open[0] ?? same[0])
        : (open.find(sameUnit) ?? open.find((e) => e.amount === null) ?? same.find((e) => e.checked && sameUnit(e)) ?? same.find((e) => e.checked && e.amount === null));
    if (!hit) {
      entries.push({ name, amount, unit, checked: false, changed: true });
    } else if (hit.checked) {
      Object.assign(hit, { amount, unit, checked: false, changed: true });
    } else if (amount !== null) {
      if (hit.amount === null) hit.unit = unit;
      hit.amount = hit.amount === null ? amount : add(hit.amount, amount);
      hit.changed = true;
    }
  }

  return {
    insert: entries.filter((e) => !e.row).map(({ name, amount, unit }) => ({ name, amount, unit })),
    update: entries.flatMap((e) => (e.row && e.changed ? [{ ...e.row, amount: e.amount, unit: e.unit, checked: e.checked }] : [])),
  };
}

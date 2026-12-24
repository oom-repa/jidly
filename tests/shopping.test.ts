import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeShopping } from "../lib/shopping.ts";

const row = (id: string, name: string, amount: number | null, unit: string | null, checked = false) => ({ id, name, amount, unit, checked });
const item = (name: string, amount: number | null = null, unit: string | null = null) => ({ name, amount, unit });

test("nová surovina se přidá i s množstvím", () => {
  assert.deepEqual(mergeShopping([], [item("Mouka", 500, "g"), item("sůl"), item(" ")]), {
    insert: [item("mouka", 500, "g"), item("sůl")],
    update: [],
  });
});

test("stejná jednotka se sečte, jiná je zvlášť", () => {
  const { insert, update } = mergeShopping([row("1", "mouka", 500, "g")], [item("mouka", 250, "g"), item("mouka", 2, "lžíce")]);
  assert.deepEqual(update, [row("1", "mouka", 750, "g")]);
  assert.deepEqual(insert, [item("mouka", 2, "lžíce")]);
});

test("sečte se i surovina uvedená v jednom receptu dvakrát", () => {
  assert.deepEqual(mergeShopping([], [item("máslo", 50, "g"), item("máslo", 30, "g"), item("máslo")]).insert, [item("máslo", 80, "g")]);
});

test("položka bez množství ho převezme, sama nic nemění", () => {
  assert.deepEqual(mergeShopping([row("1", "mléko", null, null)], [item("mléko", 200, "ml")]).update, [row("1", "mléko", 200, "ml")]);
  assert.deepEqual(mergeShopping([row("1", "mléko", 200, "ml")], [item("mléko")]), { insert: [], update: [] });
});

test("koupená položka se vrátí jen s novým množstvím", () => {
  assert.deepEqual(mergeShopping([row("1", "mouka", 500, "g", true)], [item("mouka", 200, "g")]).update, [row("1", "mouka", 200, "g")]);
  assert.deepEqual(mergeShopping([row("1", "mouka", 500, "g", true)], [item("mouka")]).update, [row("1", "mouka", null, null)]);
});

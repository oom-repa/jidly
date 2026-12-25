import assert from "node:assert/strict";
import { test } from "node:test";
import { pantryItemsUsedBy, shoppingListText } from "../lib/pantry-loop.ts";

const pantry = [
  { id: "1", name: "brambory", is_staple: false },
  { id: "2", name: "vejce", is_staple: false },
  { id: "3", name: "olej", is_staple: true },
  { id: "4", name: "kuřecí stehna", is_staple: false },
  { id: "5", name: "mléko", is_staple: false },
];

test("po dovaření se nabídnou jen suroviny ze spíže, které recept použil", () => {
  const used = pantryItemsUsedBy(["brambory", "Vejce", "olej", "kuřecí stehna bez kůže", "majoránka"], pantry);
  assert.deepEqual(used.map((p) => p.id), ["1", "2", "4"]);
});

test("tvary slov a diakritika nevadí, každá položka jen jednou", () => {
  assert.deepEqual(pantryItemsUsedBy(["brambora", "brambory"], pantry).map((p) => p.id), ["1"]);
  assert.deepEqual(pantryItemsUsedBy(["mleko"], pantry).map((p) => p.id), ["5"]);
  assert.deepEqual(pantryItemsUsedBy([], pantry), []);
});

test("nákupní seznam jako text obsahuje jen nekoupené", () => {
  const text = shoppingListText([
    { name: "jablka", amount: 1.5, unit: "kg", checked: false },
    { name: "máslo", amount: 250, unit: "g", checked: true },
    { name: "majoránka", amount: null, unit: null, checked: false },
  ]);
  assert.equal(text, "Nákupní seznam\n- 1,5 kg jablka\n- majoránka");
});

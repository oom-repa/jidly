import assert from "node:assert/strict";
import { test } from "node:test";
import { parseServings, scaleIngredients } from "../lib/servings.ts";

const ingredients = [
  { name: "mouka", amount: 500, unit: "g" },
  { name: "vejce", amount: 1, unit: "ks" },
  { name: "sůl", amount: null, unit: null },
];

test("suroviny se přepočítají na zvolený počet porcí", () => {
  assert.deepEqual(scaleIngredients(ingredients, 4, 6).map((i) => i.amount), [750, 1.5, null]);
  assert.deepEqual(scaleIngredients(ingredients, 6, 4).map((i) => i.amount), [333, 0.67, null]);
  assert.equal(scaleIngredients(ingredients, 4, 4), ingredients);
});

test("počet porcí z adresy", () => {
  assert.equal(parseServings("6"), 6);
  for (const bad of [undefined, "", "0", "-2", "2.5", "abc", "999"]) assert.equal(parseServings(bad), null);
});

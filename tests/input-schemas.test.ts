import assert from "node:assert/strict";
import { test } from "node:test";
import { LighteningSchema, NameSchema, RecipeInputSchema, ShoppingItemsSchema } from "../lib/input-schemas.ts";
import { DEMO_RECIPES } from "../lib/demo-seed.ts";

test("ukázkové odlehčené recepty projdou kontrolou", () => {
  const lightened = DEMO_RECIPES.flatMap((r) => (r.lightening ? [r.lightening] : []));
  assert.ok(lightened.length > 0);
  for (const l of lightened) LighteningSchema.parse(l);
});

test("prázdný název, záporné množství a obří recept neprojdou", () => {
  assert.equal(NameSchema.safeParse("  ").success, false);
  assert.equal(ShoppingItemsSchema.safeParse([{ name: "mrkev", amount: -1, unit: "ks" }]).success, false);
  const recipe = { title: "Guláš", description: null, servings: 4, time_min: null, kcal_estimate: null, source: "manual", lightening: null, ingredients: [] };
  assert.equal(RecipeInputSchema.safeParse({ ...recipe, steps: [] }).success, true);
  assert.equal(RecipeInputSchema.safeParse({ ...recipe, steps: Array(101).fill({ text: "Vařte.", timer_seconds: null }) }).success, false);
});

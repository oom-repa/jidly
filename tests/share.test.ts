import assert from "node:assert/strict";
import { test } from "node:test";
import { shareText, type ShareableRecipe } from "../lib/share.ts";

const recipe: ShareableRecipe = {
  title: "Lehčí penne",
  servings: 4,
  ingredients: [
    { name: "penne", amount: 400, unit: "g" },
    { name: "sůl", amount: null, unit: null },
  ],
  steps: [{ text: "Uvařte těstoviny." }, { text: "Promíchejte." }],
  time_min: 30,
  kcal: 450,
  savings: { original_kcal: 600, saved_kcal: 150 },
  base_servings: 4,
};

test("sdílený text má název, úsporu, suroviny i postup", () => {
  assert.equal(
    shareText(recipe),
    [
      "Lehčí penne\n4 porce · 30 min · ~450 kcal/porci\n🥗 Odlehčeno: −150 kcal na porci (−25 %)",
      "Suroviny:\n• 400 g penne\n• sůl",
      "Postup:\n1. Uvařte těstoviny.\n2. Promíchejte.",
      "Kalorie jsou orientační odhad.",
    ].join("\n\n"),
  );
});

test("neodlehčený recept bez kalorií je bez úspory a poznámky", () => {
  const text = shareText({ ...recipe, time_min: null, kcal: null, savings: null });
  assert.ok(text.startsWith("Lehčí penne\n4 porce\n\n"));
  assert.doesNotMatch(text, /Odlehčeno|odhad|null/);
});

test("při jiném počtu porcí upozorní na množství v postupu", () => {
  assert.match(shareText({ ...recipe, servings: 6 }), /Postup \(množství v textu platí pro 4 porce\):/);
});

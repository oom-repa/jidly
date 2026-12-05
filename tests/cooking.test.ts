import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog, defaultStaples, normalizeName } from "../lib/catalog.ts";
import { ingredientsForStep } from "../lib/step-ingredients.ts";
import { detectTimerSeconds } from "../lib/timer-detect.ts";

test("časovač se pozná z textu kroku", () => {
  assert.equal(detectTimerSeconds("Peč 20 minut dozlatova."), 1200);
  assert.equal(detectTimerSeconds("Vař 1,5 hodiny."), 5400);
  assert.equal(detectTimerSeconds("Nech 10–15 min odpočinout."), 900);
  assert.equal(detectTimerSeconds("Osol a opepři."), null);
});

test("ingredience kroku pro režim vaření", () => {
  const ingredients = [
    { name: "cibule", amount: 1, unit: "ks" },
    { name: "česnek", amount: 2, unit: "stroužky" },
    { name: "rajčata", amount: 400, unit: "g" },
  ];
  assert.deepEqual(
    ingredientsForStep("Cibuli a česnek nakrájejte nadrobno.", ingredients).map((i) => i.name),
    ["cibule", "česnek"],
  );
});

test("katalog surovin: ~150 položek a 10 základních potravin", () => {
  assert.ok(catalog.length >= 150);
  assert.equal(defaultStaples.length, 10);
  assert.ok(defaultStaples.includes("sůl"));
  assert.equal(normalizeName("  Hladká   Mouka "), "hladká mouka");
});

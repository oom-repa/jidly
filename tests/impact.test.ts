import assert from "node:assert/strict";
import { test } from "node:test";
import { kgPerYear, savedPercent, savingsSummary } from "../lib/impact.ts";

test("300 kcal denně ≈ 10 kg za rok (jako v prezentaci)", () => {
  assert.equal(kgPerYear(300), 10);
  assert.equal(kgPerYear(0), 0);
  assert.equal(kgPerYear(-50), 0);
  assert.equal(kgPerYear(100), 3.5);
});

test("úspora v procentech", () => {
  assert.equal(savedPercent(890, 225), 25);
  assert.equal(savedPercent(0, 100), 0);
  assert.equal(savedPercent(100, 300), 100);
});

test("souhrn úspor počítá jen odlehčené recepty", () => {
  const s = savingsSummary([
    { lightening: { total_kcal_saved_per_serving: 225 } },
    { lightening: null },
    { lightening: { total_kcal_saved_per_serving: 240 } },
  ]);
  assert.deepEqual(s, { count: 2, avgSaved: 233, bestSaved: 240 });
  assert.deepEqual(savingsSummary([]), { count: 0, avgSaved: 0, bestSaved: 0 });
});

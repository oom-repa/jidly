import assert from "node:assert/strict";
import { test } from "node:test";
import { HistoryEntrySchema } from "../lib/history.ts";

const nutrition = { protein_g: 1, fat_g: 1, carbs_g: 1 };
const entry = {
  input: { kind: "text", original: "guláš", url: null },
  servings: 4,
  result: {
    is_recipe: true,
    original_estimated: true,
    original_title: "Guláš",
    title: "Lehčí guláš",
    servings: 4,
    time_min: null,
    original: { ingredients: [], kcal_per_serving: 600, nutrition },
    lightened: { ingredients: [], steps: [], kcal_per_serving: 400, nutrition },
    substitutions: [],
    total_kcal_saved_per_serving: 200,
  },
};

test("záznam historie projde kontrolou, nesmysly ne", () => {
  assert.deepEqual(HistoryEntrySchema.parse(entry), entry);
  assert.equal(HistoryEntrySchema.safeParse({ ...entry, servings: 0 }).success, false);
  assert.equal(HistoryEntrySchema.safeParse({ ...entry, result: {} }).success, false);
  assert.equal(HistoryEntrySchema.safeParse({ ...entry, result: { ...entry.result, title: "x".repeat(100_001) } }).success, false);
});

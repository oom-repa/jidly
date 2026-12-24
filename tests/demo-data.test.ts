import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_PANTRY, DEMO_RECIPES, DEMO_SHOPPING, daysAgo } from "../lib/demo-seed.ts";

test("výchozí demo data neobsahují testovací zbytky", () => {
  const texts = [
    ...DEMO_RECIPES.flatMap((r) => [r.title, r.description, ...r.ingredients.map((i) => i[0]), ...r.steps.map((s) => s[0])]),
    ...DEMO_PANTRY,
    ...DEMO_SHOPPING.map((i) => i[0]),
  ];
  for (const t of texts) {
    assert.doesNotMatch(t, /\b(test|e2e|lorem|asdf|foo|xxx)\b/i, t);
    assert.doesNotMatch(t, /\b(?=[a-z]*\d)(?=\d*[a-z])[a-z0-9]{6,}\b/i, `náhodný řetězec: ${t}`);
  }
});

test("recepty mají ingredience, kroky a vznikly v posledních dnech", () => {
  assert.ok(DEMO_RECIPES.length >= 3);
  for (const r of DEMO_RECIPES) {
    assert.ok(r.ingredients.length > 0 && r.steps.length > 0, r.title);
    assert.ok(r.daysAgo >= 0 && r.daysAgo <= 14, r.title);
  }
});

test("datumy se počítají relativně k dnešku", () => {
  const now = new Date("2030-01-10T12:00:00Z");
  assert.equal(daysAgo(0, now), "2030-01-10T12:00:00.000Z");
  assert.equal(daysAgo(3, now), "2030-01-07T12:00:00.000Z");
  assert.equal(daysAgo(1, now, 2), "2030-01-09T10:00:00.000Z");
});

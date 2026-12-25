import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStreamed } from "../lib/llm/client.ts";
import { normalizeLighten, normalizeSuggest } from "../lib/llm/normalize.ts";
import { lightenUserPrompt } from "../lib/llm/prompts.ts";
import { LightenRequestSchema, LightenResponseSchema, SuggestResponseSchema } from "../lib/llm/schemas.ts";
import { STREAM_ERROR } from "../lib/llm/stream-protocol.ts";

const recipe = {
  title: "Bramboračka",
  description: "Hřeje.",
  time_min: 44.6,
  servings: 0,
  kcal_per_serving: 312.4,
  ingredients: [
    { name: "brambory", amount: 500, unit: "g", have: true },
    { name: "houby", amount: 30, unit: "g", have: false },
  ],
  steps: [
    { text: "Vař 20 minut.", timer_seconds: 1200 },
    { text: "Osol.", timer_seconds: 0 },
  ],
};

test("Co uvařím: streamovaný JSON se složí, zvaliduje a uhladí", () => {
  const text = JSON.stringify({ recipes: Array(7).fill(recipe) });
  const result = normalizeSuggest(parseStreamed(text, SuggestResponseSchema), 4);
  assert.equal(result.recipes.length, 5);
  const [r] = result.recipes;
  assert.equal(r.servings, 4);
  assert.equal(r.time_min, 45);
  assert.equal(r.kcal_per_serving, 312);
  assert.deepEqual(r.steps.map((s) => s.timer_seconds), [1200, null]);
  assert.deepEqual(r.ingredients.filter((i) => !i.have).map((i) => i.name), ["houby"]);
});

test("chyba uprostřed streamu se ukáže uživateli", () => {
  assert.throws(() => parseStreamed(`{"recipes": [${STREAM_ERROR}overloaded`, SuggestResponseSchema), /overloaded/);
});

test("nevalidní odpověď modelu neprojde", () => {
  assert.throws(() => parseStreamed(JSON.stringify({ recipes: [{ title: 1 }] }), SuggestResponseSchema), /kontrolou/);
});

test("Odlehči: náhrady a ušetřené kcal", () => {
  const raw = {
    is_recipe: true,
    original_estimated: false,
    original_title: "Kuře na smetaně",
    title: "Kuře na smetaně z 12% smetany",
    servings: 4,
    time_min: null,
    original: { ingredients: [{ name: "šlehačka 30%", amount: 250, unit: "ml" }], kcal_per_serving: 820.2, nutrition: { protein_g: 40.4, fat_g: 55.6, carbs_g: 20 } },
    lightened: {
      ingredients: [{ name: "smetana 12%", amount: 250, unit: "ml" }],
      steps: [{ text: "Vař 10 minut.", timer_seconds: 600.4 }],
      kcal_per_serving: 610.7,
      nutrition: { protein_g: 41, fat_g: 31.2, carbs_g: -2 },
    },
    substitutions: [{ original: "250 ml šlehačky 30%", replacement: "250 ml smetany 12%", kcal_saved_per_serving: 110.6, note: "Řidší omáčka." }],
    total_kcal_saved_per_serving: 209.5,
  };
  const result = normalizeLighten(parseStreamed(JSON.stringify(raw), LightenResponseSchema));
  assert.equal(result.original.kcal_per_serving, 820);
  assert.equal(result.lightened.kcal_per_serving, 611);
  assert.equal(result.lightened.steps[0].timer_seconds, 600);
  assert.equal(result.substitutions[0].kcal_saved_per_serving, 111);
  // celková úspora = rozdíl kcal na porci (820 − 611), ne číslo, které model napsal zvlášť
  assert.equal(result.total_kcal_saved_per_serving, 209);
  assert.deepEqual(result.original.nutrition, { protein_g: 40, fat_g: 56, carbs_g: 20 });
  assert.equal(result.lightened.nutrition.carbs_g, 0);
});

test("Odlehči: vstup je právě jedno z textu, odkazu a fotky", () => {
  assert.ok(LightenRequestSchema.safeParse({ recipe_text: "Guláš: 1 kg hovězího, 3 cibule, paprika, kmín." }).success);
  assert.ok(LightenRequestSchema.safeParse({ url: "https://www.recepty.cz/recept/gulas" }).success);
  assert.ok(LightenRequestSchema.safeParse({ image: { media_type: "image/jpeg", data: "A".repeat(200) } }).success);
  assert.equal(LightenRequestSchema.safeParse({}).success, false);
  assert.ok(LightenRequestSchema.safeParse({ recipe_text: "guláš" }).success, "stačí název jídla");
  assert.equal(LightenRequestSchema.safeParse({ recipe_text: " a " }).success, false);
  assert.equal(
    LightenRequestSchema.safeParse({ recipe_text: "Guláš: 1 kg hovězího, 3 cibule.", url: "https://a.cz/b" }).success,
    false,
  );
});

test("Odlehči: prompt podle druhu vstupu", () => {
  assert.match(lightenUserPrompt({ recipe_text: "Guláš" }), /Guláš/);
  assert.match(lightenUserPrompt({ url: "https://a.cz/r", page_text: "Svíčková" }), /https:\/\/a\.cz\/r[\s\S]*Svíčková/);
  assert.match(lightenUserPrompt({ image: {} }), /fotce/);
});

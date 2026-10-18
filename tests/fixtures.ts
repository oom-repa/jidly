import type { Page } from "@playwright/test";

/** Mock odpovědi /api/llm/suggest – deterministický JSON ve tvaru SuggestResponse. */
export const SUGGEST_MOCK = {
  recipes: [
    {
      title: "Rajčatové těstoviny s česnekem",
      description: "Rychlá klasika z toho, co máš doma.",
      time_min: 25,
      servings: 4,
      kcal_per_serving: 520,
      ingredients: [
        { name: "těstoviny", amount: 400, unit: "g", have: true },
        { name: "rajčata", amount: 4, unit: "ks", have: true },
        { name: "česnek", amount: 3, unit: "stroužky", have: true },
        { name: "parmazán", amount: 40, unit: "g", have: false },
        { name: "bazalka", amount: 1, unit: "hrst", have: false },
        { name: "olivový olej", amount: 2, unit: "lžíce", have: true },
      ],
      steps: [
        { text: "Dej vařit osolenou vodu na těstoviny.", timer_seconds: null },
        { text: "Česnek orestuj na oleji 2 minuty.", timer_seconds: 120 },
        { text: "Přidej rajčata a vař 10 minut.", timer_seconds: 600 },
        { text: "Smíchej s těstovinami, podávej s parmazánem a bazalkou.", timer_seconds: null },
      ],
    },
    {
      title: "Česnekové toasty s rajčaty",
      description: "Když nechceš vařit dlouho.",
      time_min: 10,
      servings: 4,
      kcal_per_serving: 300,
      ingredients: [
        { name: "chléb", amount: 8, unit: "plátky", have: false },
        { name: "rajčata", amount: 2, unit: "ks", have: true },
        { name: "česnek", amount: 2, unit: "stroužky", have: true },
      ],
      steps: [
        { text: "Chléb opeč.", timer_seconds: null },
        { text: "Potři česnekem a poklaď rajčaty.", timer_seconds: null },
      ],
    },
    {
      title: "Těstovinový salát",
      description: "Studená varianta.",
      time_min: 20,
      servings: 4,
      kcal_per_serving: 410,
      ingredients: [
        { name: "těstoviny", amount: 300, unit: "g", have: true },
        { name: "rajčata", amount: 3, unit: "ks", have: true },
      ],
      steps: [{ text: "Uvař těstoviny 9 minut a smíchej s rajčaty.", timer_seconds: 540 }],
    },
  ],
};

/** Mock odpovědi /api/llm/lighten – tvar LightenResponse. */
export const LIGHTEN_MOCK = {
  title: "Smetanové kuřecí penne",
  servings: 4,
  time_min: 30,
  original: {
    ingredients: [
      { name: "kuřecí prsa", amount: 500, unit: "g" },
      { name: "penne", amount: 400, unit: "g" },
      { name: "smetana ke šlehání 30%", amount: 250, unit: "ml" },
      { name: "máslo", amount: 50, unit: "g" },
      { name: "parmazán", amount: 100, unit: "g" },
    ],
    kcal_per_serving: 780,
  },
  lightened: {
    ingredients: [
      { name: "kuřecí prsa", amount: 500, unit: "g" },
      { name: "celozrnné penne", amount: 400, unit: "g" },
      { name: "smetana na vaření 12%", amount: 250, unit: "ml" },
      { name: "olivový olej", amount: 1, unit: "lžíce" },
      { name: "parmazán", amount: 50, unit: "g" },
    ],
    steps: [
      { text: "Uvař penne podle návodu, asi 10 minut.", timer_seconds: 600 },
      { text: "Kuře opeč na lžíci oleje.", timer_seconds: null },
      { text: "Zalij 12% smetanou a vař 5 minut.", timer_seconds: 300 },
      { text: "Vmíchej parmazán a těstoviny.", timer_seconds: null },
    ],
    kcal_per_serving: 560,
  },
  substitutions: [
    {
      original: "250 ml 30% šlehačka",
      replacement: "250 ml 12% smetana na vaření",
      kcal_saved_per_serving: 110,
      note: "Omáčka je o něco řidší, chuť téměř stejná.",
    },
    {
      original: "50 g máslo",
      replacement: "1 lžíce olivového oleje",
      kcal_saved_per_serving: 60,
      note: "Méně máslové aroma, konzistence stejná.",
    },
    {
      original: "100 g parmazán",
      replacement: "50 g parmazán",
      kcal_saved_per_serving: 50,
      note: "Slanost mírně nižší, dosol podle chuti.",
    },
  ],
  total_kcal_saved_per_serving: 220,
};

export async function mockLlm(page: Page) {
  await page.route("**/api/llm/suggest", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SUGGEST_MOCK) });
  });
  await page.route("**/api/llm/lighten", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(LIGHTEN_MOCK) });
  });
}

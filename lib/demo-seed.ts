// Výchozí ukázková data demo účtů (fiktivní, česky). Čistý modul bez DB, testy v tests/demo-data.test.ts.
// Žádné testovací zbytky: jen skutečně vypadající recepty, data relativně k dnešku.

import type { HistoryEntry } from "./history.ts";
import type { Lightening, RecipeSource } from "./types.ts";

export type DemoRecipe = {
  /** Před kolika dny recept „vznikl“ (data se generují relativně k dnešku). */
  daysAgo: number;
  title: string;
  description: string;
  servings: number;
  timeMin: number;
  kcal: number;
  source: RecipeSource;
  favorite: boolean;
  ingredients: [name: string, amount: number | null, unit: string | null][];
  steps: [text: string, timerSeconds: number | null][];
  /** Jen u odlehčených receptů (hlavní funkce Nutrimation). */
  lightening?: Lightening;
};

export const DEMO_RECIPES: DemoRecipe[] = [
  {
    daysAgo: 2,
    title: "Smetanové kuřecí penne (odlehčený)",
    description: "Odlehčená verze, ušetří ~225 kcal na porci.",
    servings: 4,
    timeMin: 30,
    kcal: 665,
    source: "lightened",
    favorite: true,
    ingredients: [
      ["kuřecí prsa", 500, "g"],
      ["celozrnné penne", 400, "g"],
      ["smetana na vaření 12%", 250, "ml"],
      ["olivový olej", 1, "lžíce"],
      ["parmazán", 50, "g"],
      ["česnek", 2, "stroužky"],
      ["žampiony", 300, "g"],
      ["petržel", 1, "hrst"],
    ],
    steps: [
      ["Těstoviny uvařte podle návodu, asi 10 minut.", 600],
      ["Kuře nakrájejte a opečte na oleji dozlatova.", null],
      ["Přidejte žampiony a česnek a restujte 5 minut.", 300],
      ["Zalijte smetanou a 5 minut provařte.", 300],
      ["Vmíchejte parmazán, těstoviny a petržel.", null],
    ],
    lightening: {
      original_text:
        "Smetanové kuřecí penne (4 porce)\n500 g kuřecích prsou, 400 g penne, 250 ml 30% smetany ke šlehání, 50 g másla, 100 g parmazánu, 2 stroužky česneku, 200 g žampionů, sůl, pepř.\nTěstoviny uvařte. Kuře osmahněte na másle, přidejte žampiony a česnek. Zalijte smetanou, vařte 10 minut, vmíchejte parmazán a těstoviny.",
      original_kcal_per_serving: 890,
      original_ingredients: [
        { name: "kuřecí prsa", amount: 500, unit: "g" },
        { name: "penne", amount: 400, unit: "g" },
        { name: "smetana ke šlehání 30%", amount: 250, unit: "ml" },
        { name: "máslo", amount: 50, unit: "g" },
        { name: "parmazán", amount: 100, unit: "g" },
        { name: "česnek", amount: 2, unit: "stroužky" },
        { name: "žampiony", amount: 200, unit: "g" },
      ],
      substitutions: [
        { original: "250 ml 30% smetany", replacement: "250 ml 12% smetany", kcal_saved_per_serving: 110, note: "Omáčka je řidší, krátkým provařením zhoustne." },
        { original: "50 g másla", replacement: "1 lžíce olivového oleje", kcal_saved_per_serving: 65, note: "Méně máslové chuti, česnek a žampiony ji vynahradí." },
        { original: "100 g parmazánu", replacement: "50 g parmazánu a petržel", kcal_saved_per_serving: 50, note: "Pořád sýrové, bylinky dodají svěžest." },
      ],
      total_kcal_saved_per_serving: 225,
      original_nutrition: { protein_g: 52, fat_g: 40, carbs_g: 78 },
      lightened_nutrition: { protein_g: 49, fat_g: 17, carbs_g: 76 },
      input_kind: "text",
      source_url: null,
    },
  },
  {
    daysAgo: 4,
    title: "Kuřecí řízek z trouby (odlehčený)",
    description: "Odlehčená verze, ušetří ~240 kcal na porci.",
    servings: 4,
    timeMin: 40,
    kcal: 410,
    source: "lightened",
    favorite: false,
    ingredients: [
      ["kuřecí prsa", 600, "g"],
      ["vejce", 2, "ks"],
      ["celozrnná strouhanka", 80, "g"],
      ["hladká mouka", 2, "lžíce"],
      ["olej ve spreji", 1, "lžička"],
      ["bramborový salát s jogurtem", 600, "g"],
    ],
    steps: [
      ["Troubu předehřejte na 220 °C.", null],
      ["Maso naklepejte, osolte a obalte v mouce, vejci a strouhance.", null],
      ["Řízky položte na plech s pečicím papírem a lehce postříkejte olejem.", null],
      ["Pečte 20 minut, v polovině otočte.", 1200],
    ],
    lightening: {
      original_text:
        "Smažený kuřecí řízek s bramborovým salátem (4 porce)\n600 g kuřecích prsou, 2 vejce, 120 g strouhanky, mouka, 300 ml oleje na smažení, bramborový salát s majonézou.",
      original_kcal_per_serving: 650,
      original_ingredients: [
        { name: "kuřecí prsa", amount: 600, unit: "g" },
        { name: "vejce", amount: 2, unit: "ks" },
        { name: "strouhanka", amount: 120, unit: "g" },
        { name: "olej na smažení", amount: 300, unit: "ml" },
        { name: "bramborový salát s majonézou", amount: 600, unit: "g" },
      ],
      substitutions: [
        { original: "smažení v oleji", replacement: "pečení v troubě se sprejem oleje", kcal_saved_per_serving: 150, note: "Obal je křupavý, jen méně mastný." },
        { original: "majonéza v salátu", replacement: "bílý jogurt s hořčicí", kcal_saved_per_serving: 90, note: "Salát je svěžejší a lehce kyselejší." },
      ],
      total_kcal_saved_per_serving: 240,
      original_nutrition: { protein_g: 45, fat_g: 38, carbs_g: 42 },
      lightened_nutrition: { protein_g: 46, fat_g: 12, carbs_g: 40 },
      input_kind: "text",
      source_url: null,
    },
  },
  {
    daysAgo: 6,
    title: "Bramboráky podle babičky",
    description: "Křupavé bramboráky s majoránkou a česnekem.",
    servings: 4,
    timeMin: 45,
    kcal: 480,
    source: "manual",
    favorite: true,
    ingredients: [
      ["brambory", 1, "kg"],
      ["vejce", 2, "ks"],
      ["česnek", 4, "stroužky"],
      ["hladká mouka", 4, "lžíce"],
      ["majoránka", 1, "lžíce"],
      ["olej", 100, "ml"],
    ],
    steps: [
      ["Brambory oloupejte, nastrouhejte najemno a nechte okapat.", null],
      ["Přidejte vejce, prolisovaný česnek, mouku, majoránku, sůl a pepř a promíchejte.", null],
      ["Na rozpáleném oleji smažte placky z obou stran dozlatova, asi 4 minuty z každé strany.", 240],
    ],
  },
  {
    daysAgo: 3,
    title: "Ovesná kaše s jablkem a skořicí",
    description: "Rychlá snídaně z vloček, mléka a strouhaného jablka.",
    servings: 1,
    timeMin: 10,
    kcal: 360,
    source: "generated",
    favorite: false,
    ingredients: [
      ["ovesné vločky", 50, "g"],
      ["mléko", 200, "ml"],
      ["jablka", 1, "ks"],
      ["skořice", 0.5, "lžičky"],
      ["med", 1, "lžička"],
    ],
    steps: [
      ["Vločky zalijte mlékem a za stálého míchání vařte 5 minut.", 300],
      ["Vmíchejte nastrouhané jablko a skořici.", null],
      ["Podávejte pokapané medem.", null],
    ],
  },
  {
    daysAgo: 1,
    title: "Kuřecí stehna s mrkví z jednoho pekáče",
    description: "Pečená stehna se zeleninou, skoro bez práce.",
    servings: 4,
    timeMin: 60,
    kcal: 540,
    source: "manual",
    favorite: false,
    ingredients: [
      ["kuřecí stehna", 4, "ks"],
      ["mrkev", 4, "ks"],
      ["brambory", 600, "g"],
      ["cibule", 2, "ks"],
      ["olej", 3, "lžíce"],
      ["mletá paprika", 1, "lžíce"],
    ],
    steps: [
      ["Troubu předehřejte na 200 °C.", null],
      ["Zeleninu nakrájejte na větší kusy, promíchejte s olejem, solí a paprikou a rozložte do pekáče.", null],
      ["Navrch položte osolená stehna a pečte 50 minut dozlatova.", 3000],
    ],
  },
];

export type DemoHistory = HistoryEntry & {
  daysAgo: number;
  /** Název receptu z DEMO_RECIPES, který z odlehčení vznikl; null = neuložené. */
  savedAs: string | null;
};

/** Uložený odlehčený recept → záznam historie, ze kterého vznikl. */
function historyOf(r: DemoRecipe & { lightening: Lightening }): DemoHistory {
  const l = r.lightening;
  const noNutrition = { protein_g: 0, fat_g: 0, carbs_g: 0 };
  return {
    daysAgo: r.daysAgo,
    savedAs: r.title,
    input: { kind: l.input_kind ?? "text", original: l.original_text, url: l.source_url ?? null },
    servings: r.servings,
    result: {
      is_recipe: true,
      original_estimated: l.original_estimated ?? false,
      original_title: l.original_text.split("\n")[0].replace(/ \(.*\)$/, ""),
      title: r.title.replace(" (odlehčený)", ""),
      servings: r.servings,
      time_min: r.timeMin,
      original: {
        ingredients: l.original_ingredients,
        kcal_per_serving: l.original_kcal_per_serving ?? r.kcal + l.total_kcal_saved_per_serving,
        nutrition: l.original_nutrition ?? noNutrition,
      },
      lightened: {
        ingredients: r.ingredients.map(([name, amount, unit]) => ({ name, amount, unit })),
        steps: r.steps.map(([text, timer_seconds]) => ({ text, timer_seconds })),
        kcal_per_serving: r.kcal,
        nutrition: l.lightened_nutrition ?? noNutrition,
      },
      substitutions: l.substitutions,
      total_kcal_saved_per_serving: l.total_kcal_saved_per_serving,
    },
  };
}

/** Historie odlehčení: uložené odlehčené recepty a dvě odlehčení, která si uživatel neuložil. */
export const DEMO_HISTORY: DemoHistory[] = [
  {
    daysAgo: 1,
    savedAs: null,
    input: { kind: "text", original: "hovězí guláš", url: null },
    servings: 4,
    result: {
      is_recipe: true,
      original_estimated: true,
      original_title: "Hovězí guláš",
      title: "Hovězí guláš zahuštěný zeleninou",
      servings: 4,
      time_min: 120,
      original: {
        ingredients: [
          { name: "hovězí kližka", amount: 800, unit: "g" },
          { name: "cibule", amount: 4, unit: "ks" },
          { name: "sádlo", amount: 80, unit: "g" },
          { name: "hladká mouka", amount: 3, unit: "lžíce" },
          { name: "mletá paprika", amount: 2, unit: "lžíce" },
        ],
        kcal_per_serving: 620,
        nutrition: { protein_g: 44, fat_g: 40, carbs_g: 18 },
      },
      lightened: {
        ingredients: [
          { name: "hovězí kližka", amount: 700, unit: "g" },
          { name: "cibule", amount: 5, unit: "ks" },
          { name: "olej", amount: 2, unit: "lžíce" },
          { name: "mrkev", amount: 2, unit: "ks" },
          { name: "mletá paprika", amount: 2, unit: "lžíce" },
        ],
        steps: [
          { text: "Cibuli nakrájejte a na oleji ji restujte 15 minut dozlatova.", timer_seconds: 900 },
          { text: "Přidejte maso na kostky, papriku a nastrouhanou mrkev a krátce orestujte.", timer_seconds: null },
          { text: "Podlijte vodou a duste pod pokličkou 90 minut doměkka.", timer_seconds: 5400 },
          { text: "Část cibule s mrkví rozmixujte a omáčku jimi zahustěte.", timer_seconds: null },
        ],
        kcal_per_serving: 430,
        nutrition: { protein_g: 40, fat_g: 22, carbs_g: 16 },
      },
      substitutions: [
        { original: "80 g sádla", replacement: "2 lžíce oleje", kcal_saved_per_serving: 120, note: "Méně výrazná chuť sádla, základ drží orestovaná cibule." },
        { original: "3 lžíce hladké mouky", replacement: "rozmixovaná cibule a mrkev", kcal_saved_per_serving: 20, note: "Omáčka je hustá a lehce nasládlá." },
        { original: "800 g kližky", replacement: "700 g kližky", kcal_saved_per_serving: 50, note: "Porce masa zůstává vydatná." },
      ],
      total_kcal_saved_per_serving: 190,
    },
  },
  {
    daysAgo: 5,
    savedAs: null,
    input: { kind: "text", original: "palačinky s marmeládou", url: null },
    servings: 4,
    result: {
      is_recipe: true,
      original_estimated: true,
      original_title: "Palačinky s marmeládou",
      title: "Celozrnné palačinky s ovocem",
      servings: 4,
      time_min: 30,
      original: {
        ingredients: [
          { name: "hladká mouka", amount: 250, unit: "g" },
          { name: "plnotučné mléko", amount: 500, unit: "ml" },
          { name: "vejce", amount: 2, unit: "ks" },
          { name: "olej", amount: 60, unit: "ml" },
          { name: "marmeláda", amount: 200, unit: "g" },
        ],
        kcal_per_serving: 590,
        nutrition: { protein_g: 14, fat_g: 22, carbs_g: 84 },
      },
      lightened: {
        ingredients: [
          { name: "celozrnná mouka", amount: 220, unit: "g" },
          { name: "polotučné mléko", amount: 500, unit: "ml" },
          { name: "vejce", amount: 2, unit: "ks" },
          { name: "olej", amount: 1, unit: "lžíce" },
          { name: "jahody", amount: 300, unit: "g" },
        ],
        steps: [
          { text: "Z mouky, mléka a vajec vyšlehejte hladké těsto a nechte ho 10 minut odpočinout.", timer_seconds: 600 },
          { text: "Na nepřilnavé pánvi vytřené olejem pečte tenké palačinky z obou stran.", timer_seconds: null },
          { text: "Naplňte je rozmačkanými jahodami.", timer_seconds: null },
        ],
        kcal_per_serving: 370,
        nutrition: { protein_g: 15, fat_g: 10, carbs_g: 55 },
      },
      substitutions: [
        { original: "200 g marmelády", replacement: "300 g jahod", kcal_saved_per_serving: 100, note: "Svěžejší a méně sladké." },
        { original: "60 ml oleje", replacement: "1 lžíce oleje na vytření pánve", kcal_saved_per_serving: 90, note: "Na nepřilnavé pánvi rozdíl nepoznáte." },
        { original: "250 g hladké mouky a plnotučné mléko", replacement: "220 g celozrnné mouky a polotučné mléko", kcal_saved_per_serving: 30, note: "Lehce oříšková chuť." },
      ],
      total_kcal_saved_per_serving: 220,
    },
  },
  ...DEMO_RECIPES.flatMap((r) => (r.lightening ? [historyOf({ ...r, lightening: r.lightening })] : [])),
];

export const DEMO_PANTRY = ["brambory", "vejce", "mrkev", "cibule", "kuřecí stehna", "mléko"];
export const DEMO_SHOPPING: [name: string, amount: number | null, unit: string | null][] = [
  ["ovesné vločky", 500, "g"],
  ["jablka", 4, "ks"],
  ["majoránka", null, null],
];


/** Okamžik před `days` dny (a `hours` hodinami) od `now`, jako ISO řetězec pro timestamptz. */
export function daysAgo(days: number, now = new Date(), hours = 0): string {
  return new Date(now.getTime() - (days * 24 + hours) * 3600_000).toISOString();
}

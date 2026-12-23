// Výchozí ukázková data demo účtů (fiktivní, česky). Čistý modul bez DB, testy v tests/demo-data.test.ts.
// Žádné testovací zbytky: jen skutečně vypadající recepty, data relativně k dnešku.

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

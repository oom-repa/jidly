// Výchozí ukázková data demo účtů (fiktivní, česky). Čistý modul bez DB, testy v tests/demo-data.test.ts.
// Žádné testovací zbytky: jen skutečně vypadající recepty, data relativně k dnešku.

import type { RecipeSource } from "./types.ts";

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
};

export const DEMO_RECIPES: DemoRecipe[] = [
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
export const DEMO_SHOPPING = ["ovesné vločky", "jablka", "majoránka"];


/** Okamžik před `days` dny (a `hours` hodinami) od `now`, jako ISO řetězec pro timestamptz. */
export function daysAgo(days: number, now = new Date(), hours = 0): string {
  return new Date(now.getTime() - (days * 24 + hours) * 3600_000).toISOString();
}

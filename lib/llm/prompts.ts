import type { LightenRequest, SuggestRequest } from "./schemas.ts";

const MEAL: Record<SuggestRequest["meal_type"], string> = {
  lunch: "oběd",
  dinner: "večeře",
  sweet: "sladké jídlo / dezert",
};
const DIET: Record<SuggestRequest["diet"], string> = {
  none: "bez omezení",
  vege: "vegetariánské (bez masa a ryb)",
  gluten_free: "bezlepkové (žádná pšenice, žito, ječmen, běžné těstoviny, pečivo, knedlíky, strouhanka)",
};

export const SUGGEST_SYSTEM = `Jsi zkušená česká kuchařka. Navrhuješ praktické recepty z toho, co má uživatel doma.
Pravidla:
- Odpovídej pouze česky, názvy surovin v 1. pádě malými písmeny.
- Navrhni 3 až 5 různorodých receptů. Preferuj recepty, kde chybí co nejméně surovin; maximálně 2–3 chybějící běžné suroviny na recept.
- U každé ingredience nastav "have": true jen pokud je ve spíži nebo mezi základními potravinami (porovnávej volně: "rajčata" ~ "rajče", "smetana na vaření 12%" ~ "smetana").
- Základní potraviny (sůl, pepř, olej…) má uživatel vždy, nemusí být ve spíži.
- Kroky piš krátce, jeden úkon = jeden krok, vhodné pro čtení nahlas. Když krok obsahuje dobu, vyplň timer_seconds.
- Dodrž počet porcí, maximální čas, typ jídla a dietu.
- kcal_per_serving je hrubý odhad.`;

export function suggestUserPrompt(req: SuggestRequest): string {
  return [
    `Spíž (co mám doma): ${req.pantry.join(", ")}`,
    `Základní potraviny (mám vždy): ${req.staples.length ? req.staples.join(", ") : "sůl, pepř, cukr, voda, olej"}`,
    `Počet porcí: ${req.servings}`,
    `Maximální čas přípravy: ${req.max_time_min ? `${req.max_time_min} minut` : "bez omezení"}`,
    `Typ jídla: ${MEAL[req.meal_type]}`,
    `Dieta: ${DIET[req.diet]}`,
    "",
    "Navrhni, co mám uvařit.",
  ].join("\n");
}

export const LIGHTEN_SYSTEM = `Jsi česká nutriční poradkyně a kuchařka. Dostaneš recept ve volném textu a vrátíš TÝŽ recept v méně kalorické verzi.
Pravidla:
- Zachovej charakter jídla a postup; měň jen suroviny za méně kalorické náhrady (30% šlehačka → 12% smetana, máslo → bílý jogurt, smažení → pečení, cukr → méně cukru nebo ovoce, majonéza → řecký jogurt, bílá mouka → celozrnná apod.).
- Pro každou náhradu uveď odhad ušetřených kcal na porci a jednu větu o dopadu na chuť/konzistenci.
- Pokud některou surovinu není rozumné měnit, nech ji a do tabulky náhrad ji nedávej.
- Kroky odlehčené verze piš krátce (jeden úkon = jeden krok), česky, vhodné pro čtení nahlas; když krok obsahuje dobu, vyplň timer_seconds.
- Odpovídej pouze česky. Kalorie jsou hrubé odhady.`;

export function lightenUserPrompt(req: LightenRequest): string {
  return `Recept k odlehčení:\n\n${req.recipe_text}`;
}

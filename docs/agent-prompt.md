# Prompt pro coding agenta — Jídly (Kuchařka naruby, 3 funkce v jedné appce, MVP)

> Dodej KOMPLETNÍ, funkční aplikaci — ne kostru. Tři funkce níže musí fungovat všechny, end-to-end. Repo: oom-repa/jidly. Deploy cíl: Vercel (Next.js) + Supabase. Zdroj: Trello https://trello.com/c/v2mfPxhG

## Kontext a cíl
Vícefunkční kuchařská appka: (1) KUCHAŘKA NARUBY — nevybíráš recept, zadáš suroviny, co máš doma, appka doporučí, co uvařit; (2) ODLEHČENÍ RECEPTU — vložíš svůj recept a dostaneš TÝŽ recept s méně kalorickými náhradami („zhubneš, ani si toho nevšimneš"); (3) HANDS-FREE VAŘENÍ — recept rozdrobený na kroky, appka je čte nahlas a ovládá se hlasem (špinavé ruce).

## Tech stack
Next.js (App Router) + TypeScript + Tailwind, mobile-first PWA; Supabase (Postgres, Auth e-mail+heslo); Anthropic API (Claude) na generování receptů a náhrad — pouze přes serverovou route, klíč nikdy na klientu, výstup strukturovaný JSON validovaný zodem; Web Speech API: SpeechSynthesis (čtení, cs-CZ) + SpeechRecognition (povely). Dockerfile, self-host; žádné Vercel-only funkce, ale musí běžet na Vercelu bez úprav.

## Co postavit
1. **Spíž (vstup pro funkci 1)**: seznam „co mám doma" — rychlé přidávání s našeptávačem nad seznamem běžných surovin (seed ~150 položek s kategoriemi). Sekce ZÁKLADNÍ POTRAVINY (sůl, pepř, cukr, voda, olej, základní koření…) — konfigurovatelný checklist, defaultně zapnuto, do dotazů se přidává automaticky a nemusí se zadávat.
2. **Funkce 1 — Co uvařím (jádro)**: tlačítko „Navrhni recepty" → serverová route pošle Claude spíž + základní potraviny + preference (počet porcí, max. čas, typ jídla: oběd/večeře/sladké, dieta: bez omezení/vege/bez lepku) → vrátí 3–5 receptů jako STRUKTUROVANÝ JSON: název, čas, porce, ingredience (množství, jednotka, mám/nemám — označit, co chybí!), kroky, odhad kcal/porce. Zobraz jako karty; recept jde ULOŽIT do mé kuchařky; chybějící ingredience jedním klikem do NÁKUPNÍHO SEZNAMU (jednoduchý checklist v appce).
3. **Funkce 2 — Odlehči recept**: textarea „vlož svůj recept" (volný text) → Claude vrátí strukturovaně: původní vs. odlehčená verze vedle sebe, tabulka náhrad (30% šlehačka → 12% smetana, máslo → jogurt…) s odhadem ušetřených kcal na porci a poznámkou k dopadu na chuť/konzistenci. Výsledek jde uložit do mé kuchařky. Decentní disclaimer: kalorické hodnoty jsou odhady.
4. **Funkce 3 — Režim vaření (hands-free)**: u každého uloženého receptu tlačítko „Vařit" → fullscreen: jeden krok = jedna obrazovka, obří písmo, ingredience kroku po ruce; appka krok PŘEČTE NAHLAS; hlasové povely „další", „zpět", „opakuj", „ingredience"; velká tlačítka jako fallback; obrazovka nezhasíná (Wake Lock API); vestavěné časovače, když krok obsahuje čas („peč 20 minut" → tlačítko spustit časovač, zvuková signalizace).
5. **Moje kuchařka**: uložené recepty (z funkce 1 i 2 i ručně založené), hledání, oblíbené.

## Datový model
pantry_items (user, name, is_staple), recipes (user, title, servings, time_min, kcal_estimate, source: generated|lightened|manual), recipe_ingredients (recipe, name, amount, unit), recipe_steps (recipe, position, text, timer_seconds nullable), shopping_list (user, name, checked).

## Co ZÁMĚRNĚ nestavět
Napojení na e-shopy / nákupní agenty (fáze 2 — jen čistý interní nákupní seznam), fotky jídel, komunita/sdílení, přesná nutriční databáze, platby, nativní appka.

## Design
Kuchyňské, hravé, ale čitelné; režim vaření = extrémní čitelnost z 1 metru. Vše česky.

## Setup
.env.example (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY), SQL migrace + RLS (supabase/migrations), seed: 150 surovin, 10 základních potravin, 5 ukázkových receptů, README (dev, Docker, Vercel), GitHub Actions CI (lint, typecheck, build).

## Hotovo, když
1. Naklikám spíž, dostanu recepty s vyznačením, co mi chybí, a chybějící hodím do nákupního seznamu.
2. Vložím vlastní recept a dostanu odlehčenou verzi s tabulkou náhrad a ušetřenými kcal.
3. Spustím režim vaření: čte kroky nahlas, reaguje na „další", časovač zazvoní, displej nezhasne.
4. `npm run build` projde bez chyb; Playwright test pokrývá body 1–2 (mock LLM route).

# Jídly — kuchařka naruby

Mobile-first PWA: **(1) Co uvařím** – zadáš, co máš ve spíži, Claude navrhne 3–5 receptů a označí, co chybí (jedním klikem do nákupního seznamu); **(2) Odlehči recept** – vložíš vlastní recept a dostaneš týž recept s méně kalorickými náhradami, tabulkou náhrad a ušetřenými kcal; **(3) Režim vaření** – hands-free: čtení kroků nahlas (cs-CZ), hlasové povely „další / zpět / opakuj / ingredience / časovač“, Wake Lock, vestavěné časovače. Plus **Moje kuchařka** (hledání, oblíbené, ruční recepty) a **Nákupní seznam**.

Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4, Supabase (Postgres, Auth e-mail+heslo, RLS, **výhradně schéma `jidly`**), Anthropic API (`claude-haiku-5-5`, structured outputs validované zodem) pouze přes serverové routy `src/app/api/llm/*`.

## Lokální vývoj

```bash
npm install
cp .env.example .env.local   # doplň hodnoty
npm run dev                  # http://localhost:3000
```

Bez vyplněných `NEXT_PUBLIC_SUPABASE_*` běží appka v **demo režimu** (bez přihlášení, data jen v localStorage prohlížeče, ukázkové recepty ze seedu). Bez `ANTHROPIC_API_KEY` vrací LLM routy 503 s českou hláškou; UI jinak funguje.

Kontrola kvality:

```bash
npm run lint && npm run typecheck && npm run build
npx playwright install --with-deps chromium
npx playwright test          # scénáře 1–2 s mockovanou LLM route (+ validace API)
```

Pokud nelze stáhnout prohlížeč, lze podstrčit vlastní Chromium: `CHROMIUM_PATH=/cesta/k/chrome npx playwright test`.

## Supabase (sdílený projekt, schéma `jidly`)

1. Spusť `supabase/migrations/20261018000000_jidly_schema.sql` (SQL editor nebo `supabase db push`). Vytvoří schéma `jidly`, tabulky, RLS policy (`auth.uid() = user_id`) a granty. Nic nejde do `public`.
2. Spusť `supabase/seed.sql` (idempotentní): 186 surovin katalogu (z toho 10 základních potravin), 5 ukázkových receptů (`user_id null`, jen ke čtení). Seed se generuje z `src/data/*.json` příkazem `npm run seed:gen`.
3. **Důležité:** v Supabase *Project Settings → API → Exposed schemas* přidej `jidly` (jinak PostgREST vrátí „The schema must be one of the following…“). Klienti mají nastaveno `db: { schema: 'jidly' }`.
4. Auth: povol provider *Email*. Pro rychlejší testování lze vypnout „Confirm email“.

Datový model: `pantry_items` (user, name, is_staple), `recipes` (user, title, servings, time_min, kcal_estimate, source generated|lightened|manual, is_favorite, lightening jsonb), `recipe_ingredients`, `recipe_steps` (position, text, timer_seconds), `shopping_list` (user, name, checked), `ingredient_catalog` (seed), `user_settings`.

## Proměnné prostředí

| Proměnná | Kde | Popis |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | klient i server | URL projektu |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | klient i server | anon key (RLS chrání data) |
| `SUPABASE_SERVICE_ROLE_KEY` | jen server | zatím nepoužito appkou; rezervováno pro admin skripty, nikdy na klienta |
| `ANTHROPIC_API_KEY` | jen server | používají pouze `src/app/api/llm/*` |
| `ANTHROPIC_MODEL` | jen server, volitelné | výchozí `claude-haiku-5-5` |

## Docker (self-host)

```bash
docker build -t jidly \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ... .
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=sk-ant-... \
  -e NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ... jidly
```

`NEXT_PUBLIC_*` se zapékají do klientského bundlu, proto musí být i v build-arg. Image používá `output: standalone` (zapíná `NEXT_OUTPUT_STANDALONE=1`).

## Vercel

Import repa → framework Next.js, bez dalších úprav. V *Environment Variables* nastav `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (a volitelně `SUPABASE_SERVICE_ROLE_KEY`). LLM routy mají `maxDuration = 60`.

## Struktura

- `src/app/*` – stránky: `/spiz`, `/co-uvarim`, `/odlehci`, `/kucharka`, `/kucharka/[id]`, `/kucharka/novy`, `/nakup`, `/varit/[id]`, `/login`
- `src/app/api/llm/{suggest,lighten}` – serverové routy (zod vstup i výstup, structured outputs)
- `src/lib/repo/*` – datová vrstva: `SupabaseRepo` (produkce) a `LocalRepo` (demo/testy)
- `src/hooks/useSpeech.ts`, `useWakeLock.ts`, `useTimer.ts` – Web Speech, Wake Lock, časovače
- `src/proxy.ts` – obnova session + ochrana stránek (Next 16 „proxy“ = dřívější middleware)
- `supabase/` – migrace + seed; `tests/` – Playwright; `docs/DECISIONS.md` – rozhodnutí

Poznámka k hlasu: `SpeechRecognition` funguje v Chrome/Edge/Safari (vyžaduje HTTPS a povolení mikrofonu); ve Firefoxu je k dispozici jen čtení nahlas a velká tlačítka. Kalorické hodnoty jsou odhady modelu.

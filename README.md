# Jídly – kuchařka naruby

Mobilní webová appka (PWA) se třemi funkcemi: **Co uvařím** (zadáš, co máš doma, Claude navrhne 3–5 receptů a vyznačí, co chybí; chybějící jedním klikem do nákupního seznamu), **Odlehči recept** (vložíš vlastní recept, dostaneš týž recept s méně kalorickými náhradami a tabulkou ušetřených kcal) a **režim vaření** (krok po kroku nahlas, hlasové povely „další / zpět / opakuj / ingredience“, časovače, obrazovka nezhasíná). Zadání: [Trello karta](https://trello.com/c/v2mfPxhG).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Anthropic API (Claude, strukturovaný výstup, streamovaný), Web Speech API + Wake Lock v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Struktura

- `app/` – stránky (`spiz`, `co-uvarim`, `odlehci`, `kucharka`, `nakup`, `varit/[id]`), server actions `app/actions.ts` (veškerá práce s daty, vždy jen data přihlášeného uživatele), `app/api/llm/*` (volání Claude), `app/api/health`
- `lib/llm/` – prompty, zod schémata, streamování (`anthropic.ts` na serveru, `client.ts` v prohlížeči), `normalize.ts`
- `hooks/` – hlas (`useSpeech`), časovač, Wake Lock
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – 5 ukázkových receptů
- `data/ingredients.json` – 186 běžných surovin pro našeptávač, z toho 10 základních potravin
- `tests/*.test.ts` – `node --test`

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole a Anthropic
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, `DATABASE_URL` a `NEON_AUTH_BASE_URL` jako *sensitive*, `ANTHROPIC_API_KEY` jako sdílená proměnná týmu. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

Prompty pro generování receptů jsou v `lib/llm/prompts.ts` a repo je veřejné. Kalorické hodnoty jsou odhady modelu.

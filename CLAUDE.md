# Jídly — konvence pro coding agenta

Zadání: Trello karta https://trello.com/c/v2mfPxhG (původní prompt + komentář „Nasazení a úprava promptu“ + doplnění k Vercelu). Postup nasazení: `PLAYBOOK.md` v `oom-repa/factory`.

## Stack (neměnit, nepřidávat služby)
Next.js 16 App Router + TypeScript + Tailwind 4, mobile-first PWA. Neon Postgres (projekt `jidly`, Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Anthropic API jen přes `app/api/llm/*` (klíč nikdy na klientu), odpověď se streamuje a JSON validuje zodem na klientu. Web Speech API v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta. UI česky. Žádný Supabase.

## Data a oprávnění
- Migrace ručně v `migrations/NNN_*.sql`, runner `scripts/migrate.mjs` (na Vercelu při produkčním buildu). **Nasazenou migraci needitovat**, změna = nový soubor. `lib/schema.ts` zrcadlí migrace.
- Uživatelé jsou v `neon_auth`; v tabulkách jen `user_id text`. RLS se nepoužívá: každá server action v `app/actions.ts` volá `requireUser()` a filtruje podle `user_id`.
- Recepty s `user_id NULL` jsou ukázky ze `seed.sql` (všichni čtou, nikdo nemění).
- Katalog surovin pro našeptávač je v `data/ingredients.json`.

## Env
`.env.example`: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `ANTHROPIC_API_KEY` (volitelně `ANTHROPIC_MODEL`). Repo je veřejné: žádné tajné hodnoty ani hesla testovacích účtů.

## Kvalita
`npm test` (node --test, čisté moduly s relativními importy `.ts`), `npm run lint`, `npx tsc --noEmit`, `npm run build` musí projít. Commity malé, do `master`.

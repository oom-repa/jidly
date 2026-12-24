# Jídly — konvence pro coding agenta

Zadání: sekce „Kontext“ v `README.md`. Postup nasazení: `PLAYBOOK.md` v `oom-repa/factory`.

## Stack (neměnit, nepřidávat služby)
Next.js 16 App Router + TypeScript + Tailwind 4, mobile-first PWA. Neon Postgres (projekt `jidly`, Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Anthropic API jen přes `app/api/llm/*` (klíč nikdy na klientu), odpověď se streamuje a JSON validuje zodem na klientu. Web Speech API v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta. UI česky. Žádný Supabase.

## Data a oprávnění
- Migrace ručně v `migrations/NNN_*.sql`, runner `scripts/migrate.mjs` (na Vercelu při produkčním buildu). `lib/schema.ts` zrcadlí migrace.
- **Do ostrého provozu** se nové migrace nepíšou: změna schématu patří rovnou do `migrations/001_init.sql`, databáze se smaže a naplní znovu demo daty (`lib/demo-seed.ts`). Před mazáním zkontrolovat obsah a udělat snapshot; účty v `neon_auth` a tabulku `feedback` nechat. **Od ostrého provozu** nasazenou migraci needitovat, změna = nový soubor.
- Uživatelé jsou v `neon_auth`; v tabulkách jen `user_id text`. RLS se nepoužívá: každá server action v `app/actions.ts` volá `requireUser()` a filtruje podle `user_id`.
- Recepty s `user_id NULL` jsou ukázky ze `seed.sql` (všichni čtou, nikdo nemění).
- Katalog surovin pro našeptávač je v `data/ingredients.json`.

## Env
`.env.example`: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `ANTHROPIC_API_KEY` (volitelně `ANTHROPIC_MODEL`). Repo je veřejné: žádné tajné hodnoty ani hesla testovacích účtů.

## Kvalita
`npm test` (node --test, čisté moduly s relativními importy `.ts`), `npm run lint`, `npx tsc --noEmit`, `npm run build` musí projít. Commity malé, do `master`.

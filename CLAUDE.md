# Nutrimation — konvence pro coding agenta

Zadání: sekce „Kontext“ v `README.md`. Postup nasazení: `PLAYBOOK.md` v `oom-repa/factory`.

## Stack (neměnit, nepřidávat služby)
Next.js 16 App Router + TypeScript + Tailwind 4, mobile-first PWA. Neon Postgres (projekt `nutrimation`, Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo), e-maily k účtu přes Cloudflare Email Service. Anthropic API jen přes `app/api/llm/*` (klíč nikdy na klientu), odpověď se streamuje a JSON validuje zodem na klientu. Web Speech API v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta. UI česky. Žádný Supabase.

## Data a oprávnění
- Migrace ručně v `migrations/NNN_*.sql`, runner `scripts/migrate.mjs` (na Vercelu při produkčním buildu). `lib/schema.ts` zrcadlí migrace.
- **Appka je v testovacím provozu** (mezi vývojem a ostrým provozem): v databázi jsou účty a zpětná vazba skutečných testerů, jinak jen předprodukční data.
  - Do ostrého provozu se nedělají nové migrace: změna schématu se píše do `migrations/001_init.sql`. Runner ji na už založené databázi nespustí, takže se před nasazením buď ručně doplní, nebo se databáze smaže a vygeneruje znovu.
  - Hromadně mazat jen na výslovný pokyn majitele, po snapshotu: `npm run db:wipe-testers` (účty v `neon_auth`, `feedback` a ukázkové recepty zůstanou).
  - Do repa, seedu ani ukázek nepatří nic od testerů, jen vymyšlená data.
  - Štítek `před ostrým provozem` zůstává na věcech, bez kterých se testovat dá.
- Uživatelé jsou v `neon_auth`; v tabulkách jen `user_id text`. RLS se nepoužívá: každá server action v `app/actions.ts` volá `requireUser()` a filtruje podle `user_id`. Novou funkci přidat i do `tests/db/access.test.ts`.
- Recepty s `user_id NULL` jsou ukázky ze `seed.sql` (všichni čtou, nikdo nemění).
- Katalog surovin pro našeptávač je v `data/ingredients.json`.

## Env
`.env.example`: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `ANTHROPIC_API_KEY` (volitelně `ANTHROPIC_MODEL`), `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_EMAIL_TOKEN`, `ADMIN_EMAILS`, `SIGNUP_CLOSED`. Repo je veřejné: žádné tajné hodnoty ani hesla testovacích účtů.

## Kvalita
`npm test` (node --test, čisté moduly s relativními importy `.ts`), `npm run test:db` (oprávnění nad místním Postgresem), `npm run lint`, `npx tsc --noEmit`, `npm run build` musí projít. Commity malé, do `master`.

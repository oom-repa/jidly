# Jidly — konvence pro coding agenta

Zadání: `docs/agent-prompt.md` (zdroj: Trello karta). Dodávej kompletní, funkční flow; „Hotovo, když" = akceptační testy.

## Stack (neměnit, nepřidávat služby)
Next.js App Router + TypeScript + Tailwind, PWA. Supabase (Postgres, Auth e-mail+heslo, RLS). Anthropic API jen přes `src/app/api/llm/*` route (klíč nikdy na klientu), výstup JSON validovaný zodem. Dockerfile + běh na Vercelu bez úprav. UI česky.

## Sdílená databáze
Jeden Supabase projekt je sdílený mezi více aplikacemi. Tato appka používá **výhradně schéma `jidly`** (`create schema if not exists jidly`). Žádné tabulky v `public`. V supabase-js klientech nastav `db: { schema: 'jidly' }`. RLS na každé tabulce (`auth.uid() = user_id`). Migrace v `supabase/migrations/`, seed v `supabase/seed.sql` — idempotentní (`if not exists`, `on conflict do nothing`). Po přidání schématu je potřeba ho zařadit do Supabase „Exposed schemas" (API settings) — poznamenat v README.

## Env
`.env.example`: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY. Model: `claude-haiku-5-5` (levné), výstup `max_tokens` střídmě.

## Kvalita
`npm run lint && npm run typecheck && npm run build` musí projít; CI v `.github/workflows/ci.yml`. Playwright testy pro scénáře 1–2 s mockovanou LLM route. Commity malé, česky nebo anglicky, bez nepodstatných změn.

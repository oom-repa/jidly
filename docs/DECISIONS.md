# Rozhodnutí při implementaci

- **Next.js 16.4.2**: `middleware.ts` je nově `src/proxy.ts`; `output: standalone` jen pro Docker (`NEXT_OUTPUT_STANDALONE=1`), protože `next start` se standalone nefunguje a Vercel standalone nepotřebuje. Nepoužívám `cacheComponents` (obsah je per-user, renderuje se na klientu).
- **Demo režim bez env**: `src/lib/supabase/env.ts` – když chybí `NEXT_PUBLIC_SUPABASE_*`, klient se nevytváří a datová vrstva přepne na `LocalRepo` (localStorage). Build, CI a Playwright testy tak běží bez backendu; produkce se chová identicky přes `SupabaseRepo`. Stejné rozhraní `Repo` pro obě implementace.
- **Datová vrstva na klientu** (supabase-js + RLS, bez server actions): nejjednodušší pro PWA; server používáme jen pro LLM routy a session refresh v proxy.
- **Structured outputs**: `output_config.format = zodOutputFormat(schema)` (SDK 0.135) + vlastní `safeParse` výstupu; ve schématu pro model nepoužívám číselná omezení (`min/max`), ta aplikuji až v post-processingu routy. `max_tokens` 4000 (suggest) / 3000 (lighten).
- **Seed = 186 surovin** (zadání říká ~150) ve 12 kategoriích, 10 základních potravin, 5 ukázkových receptů s `user_id null` (RLS: jen čtení pro přihlášené). `seed.sql` je generovaný z `src/data/*.json`, které zároveň slouží demo režimu a našeptávači jako fallback.
- **Základní potraviny** = `pantry_items.is_staple = true`; při prvním použití se zapnou defaulty (příznak `user_settings.staples_initialized`), uživatel je může vypínat/přidávat. Do LLM dotazu jdou v poli `staples`.
- **Odlehčený recept** se ukládá jako běžný recept (`source = lightened`, ingredience + kroky odlehčené verze) a metadata (původní text, původní ingredience, náhrady, ušetřené kcal) v `recipes.lightening jsonb` – bez další tabulky.
- **Časovače**: model vrací `timer_seconds`; fallback `detectTimerSeconds()` (regex „peč 20 minut“, „1,5 hodiny“) pro ruční recepty. Zvuk přes Web Audio (bez souborů) + vibrace.
- **Hlas**: rozpoznávání je pozastavené během mluvení appky (aby neslyšela sama sebe), automatický restart po `onend`, povely s/bez diakritiky. Fallback: velká tlačítka + šipky na klávesnici.
- **Wake Lock**: požaduje se po startu vaření a znovu při návratu do karty; při nedostupnosti se zobrazí poznámka.
- **PWA**: `app/manifest.ts` + jednoduchý `public/sw.js` (cache statiky a navigací, API nikdy), registruje se jen v produkci.
- **Playwright**: chromium build z `cdn.playwright.dev` nebylo v sandboxu možné stáhnout (egress proxy), testy proto běžely s předinstalovaným Chromiem 141 přes `CHROMIUM_PATH`; config to podporuje, CI používá standardní `npx playwright install`.
- **Ikony** generované skriptem (PIL) – poklice s úsměvem, maskable varianta.

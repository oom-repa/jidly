# Nutrimation – odlehčené recepty

Mobilní webová appka (PWA), která **odlehčí jakýkoliv recept**: vložíte text, odkaz na stránku s receptem nebo fotku a AI vrátí týž recept ve zdravější verzi. Výsledek má „Savings Badge“ (ušetřené kcal na porci i na celý recept, procento úspory), tabulku náhrad s dopadem na chuť, srovnání bílkovin, tuků a sacharidů, výpočet „Malá změna, velká proměna“ (co úspora udělá za rok) a jedním klikem nákupní seznam. Vedlejší funkce v menu „Další“: rychlovka ze spíže (návrh receptů z toho, co je doma), spíž a vaření krok po kroku nahlas.

Adresa: **https://nutrimation.com**. Appka je v testovacím provozu.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Anthropic API (Claude, strukturovaný výstup, streamovaný; u fotky obrázek ve zprávě), Web Speech API + Wake Lock v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

Vyzkoušení bez registrace: na úvodní stránce tlačítko „Jen se podívat (ukázkový účet)“, ručně jméno `kuchařka Jana` nebo `demo` a heslo `demo`. Server jméno přeloží na účet `ukazka@nutrimation.com` a skutečné heslo odvodí z `DATABASE_URL` (`lib/demo-account.ts`); účet zakládá nasazení (`scripts/demo-account.mjs`), zvenku ho zaregistrovat nejde. Je společný pro všechny, proto má nahoře upozornění, heslo mu změnit nejde a při prvním otevření po třetí hodině ranní se vrátí do výchozího stavu. Ručně to jde tlačítkem „Přegenerovat demo data“ na stránce „O testovací verzi“.

Každý nový uživatel dostane po přihlášení jednou ukázková data (5 receptů, z toho 2 odlehčené, historie odlehčení, spíž, nákupní seznam; obsah `lib/demo-seed.ts`, zakládání `lib/demo-data.ts`, značka v tabulce `demo_seeded`).

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Většina lidí, kteří chtějí jíst zdravěji nebo zhubnout, nechce opustit svá oblíbená jídla a na diety nemá čas. Existující aplikace jsou pasivní deníky kalorií (zapisuje se až po jídle) nebo sbírky „zdravých receptů“. Neřeší klíčovou chvíli: přípravu jídla a výběr surovin u receptů, které člověk už vaří.

### Pro koho
Lidé, kteří vaří doma podle běžných receptů a chtějí jíst lehčeji bez radikální změny jídelníčku.

### Co má appka dělat (hlavní průchod)
- Vložit recept jakkoliv: jen název jídla, volný text, odkaz na stránku s receptem, fotka (kuchařka, kartička, screenshot).
- Dostat týž recept v lehčí verzi: zachovaná chuť a charakter jídla, měněné jen suroviny a technika.
- Savings Badge: ušetřené kalorie na porci a na celý recept, procento úspory.
- Tabulka náhrad (původně → náhrada, ušetřené kcal, dopad na chuť), srovnání surovin a základní nutriční analýza (bílkoviny, tuky, sacharidy).
- Motivace „Malá změna, velká proměna“: orientační úbytek za rok, když se jídlo jí pravidelně.
- Uložit recept do Mých receptů (filtr odlehčených, souhrn úspor) a suroviny poslat do nákupního seznamu.

### Vedlejší funkce (v appce schované pod „Další“)
- Rychlovka ze spíže: návrh 3–5 receptů z toho, co je doma, chybějící suroviny do nákupu.
- Spíž s našeptávačem a smyčkou nákup → spíž → po vaření odebrat, co došlo.
- Vaření krok po kroku nahlas: čtení kroků, hlasové povely, časovače, displej nezhasíná.

### Co záměrně není v rozsahu
- Vlastní nutriční databáze (kalorie a živiny jsou odhady AI), platby a předplatné, reklamy, napojení na e-shopy, spíž z účtenek, komunita, nativní appka.

### Hotovo, když
1. Vložím text receptu a dostanu odlehčenou verzi se Savings Badge, tabulkou náhrad a nutričními hodnotami.
2. Totéž funguje s odkazem na běžný receptový web a s fotkou receptu.
3. Odlehčený recept uložím, jeho suroviny pošlu do nákupu a v Mých receptech vidím souhrn úspor.

### Co má prototyp ověřit
- Je odlehčení dost dobré, aby lidé jídlo opravdu uvařili a chutnalo jim? (palec nahoru/dolů, zpětná vazba po vaření)
- Stačí vstup odkazem a fotkou, aby recept nemuseli přepisovat?
- Odliší se to od obecného chatbota, který umí recept „přepsat na lehčí“ taky? Hodnota má být v rychlosti, české nabídce surovin, uložené historii a úsporách v čase.

### Rizika a hranice
- Kalorie a živiny jsou odhady modelu; pro důvěryhodnost bude potřeba vlastní databáze surovin.
- Zdravotní tvrzení opatrně: appka neslibuje léčbu ani konkrétní hubnutí, výpočet za rok je orientační.
- Prompty jsou ve veřejném repu. Volání AI něco stojí; hlídat limity.
- Načítání odkazů: jen veřejné http(s) adresy, ne IP adresy ani interní jména; některé weby automatické načtení blokují.
- Hlasové ovládání a čtení závisí na podpoře v prohlížeči.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Testovací verze

Stejný text je v appce na stránce „O testovací verzi“ (`/o-demu`).

Appka se teprve zkouší. Může být chvíli nedostupná a data můžeme kdykoliv smazat. Chyby a nápady se píšou přes tlačítko „Zpětná vazba“ na každé stránce. Každý účet vidí jen svá data; ukázkový účet je společný a každou noc se vrací do výchozího stavu. Co se ukládá a kam se to posílá, je na `/udaje`.

**Co vyzkoušet**
1. Založte si účet. Pro začátek v něm najdete pár ukázkových receptů.
2. V „Odlehčit“ vložte vlastní recept jako text, potom zkuste odkaz z webu a fotku z kuchařky.
3. Podívejte se na ušetřené kalorie a tabulku náhrad. Uvařili byste to takhle?
4. Recept uložte a suroviny pošlete do Nákupu.
5. Uvařte ho, třeba krok po kroku nahlas, a po dovaření dejte palec nahoru, nebo dolů.

**Co funguje**
- Odlehčení receptu (hlavní funkce): napíšete název jídla nebo vložíte text, odkaz či fotku a AI (Claude) vrátí týž recept v lehčí verzi. Z názvu se vezme běžná receptura.
- Savings Badge: ušetřené kalorie na porci i na celý recept a procento úspory.
- Tabulka náhrad s dopadem na chuť, srovnání surovin, bílkovin, tuků a sacharidů a postup odlehčené verze.
- „Malá změna, velká proměna“: kolik by úspora udělala za rok, když jídlo jíte 1–7× týdně.
- Volba počtu porcí s přepočtem surovin, suroviny jedním klikem do nákupního seznamu, uložení do Mých receptů.
- Historie: posledních 30 odlehčení se pamatuje samo, i neuložená.
- Sdílení receptu jako textu; příjemce nepotřebuje účet.
- Navíc (v menu Další): rychlovka ze spíže, spíž a vaření krok po kroku nahlas.

**Co zatím chybí**
- Kalorie a živiny jsou odhady AI, vlastní nutriční databáze zatím chybí.
- Některé weby automatické načtení odkazu blokují, pak pomůže vložit recept jako text.
- Nákupní seznam nejde odeslat do e-shopu, jen zkopírovat jako text.
- Veřejný odkaz na recept je zatím jen atrapa; recept jde poslat jako text.
- Spíž se neplní z účtenek. Placená verze a reklamy nejsou.
- Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome).
- AI má denní strop na účet i na celou appku. Když se vyčerpá, funguje zase další den.

## Struktura

- `app/` – stránky (`odlehci` = hlavní, `kucharka` = Moje recepty, `nakup`, `dalsi`, `spiz`, `co-uvarim`, `varit/[id]`, `ucet`, `udaje` = zpracování údajů, `prehled` = počty pro provozovatele), server actions `app/actions.ts` (veškerá práce s daty, vždy jen data přihlášeného uživatele), `app/api/llm/*` (volání Claude), `app/api/health`
- `lib/llm/` – prompty, zod schémata, streamování (`anthropic.ts` na serveru, `client.ts` v prohlížeči), `normalize.ts`
- `lib/recipe-page.ts` – načtení receptu z odkazu (kontrola adresy, schema.org JSON-LD, jinak text stránky); `lib/image-resize.ts` – zmenšení fotky v prohlížeči; `lib/impact.ts` – úspora v procentech, orientační kg za rok, souhrn úspor
- `hooks/` – hlas (`useSpeech`), časovač, Wake Lock
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – schéma databáze (na Vercelu při produkčním buildu; do ostrého provozu se mění přímo v `001_init.sql`, viz `CLAUDE.md`); `seed.sql` – 5 ukázkových receptů
- `data/ingredients.json` – 186 běžných surovin pro našeptávač, z toho 10 základních potravin
- `tests/*.test.ts` – `node --test`, databázi nepoužívají; `tests/db/` – dva uživatelé nad skutečným Postgresem, nikdo se nedostane k cizím datům

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole a Anthropic
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
TEST_DATABASE_URL=postgresql://postgres@localhost:5432/test npm run test:db   # databázi celou smaže, proto jen localhost
```

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, `DATABASE_URL` a `NEON_AUTH_BASE_URL` jako *sensitive*, `ANTHROPIC_API_KEY` jako sdílená proměnná týmu. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

**Adresy:** appka běží jen na `https://nutrimation.com`. `www` a domény `nutrimation.cz`, `.cloud`, `.info`, `.online` a `.store` tam přesměrují pravidla v Cloudflare (*Rules → Redirect Rules*), `jidly.vercel.app` přesměruje `next.config.ts`.

**Náhledy:** mají mít vlastní větev databáze s vlastním přihlášením. V prostředí Preview proto patří jiné `DATABASE_URL` a `NEON_AUTH_BASE_URL` než v produkci a `PREVIEW_DATABASE=1`, které na náhledech zapne migrace. Adresy `*.vercel.app` jsou povolené jen v Neon Auth náhledové větve.

**Registrace a limity:** registrace je otevřená, účet se potvrzuje odkazem z e-mailu. `SIGNUP_CLOSED=1` ji okamžitě zavře (stávající účty fungují dál), `SIGNUP_DAILY_LIMIT` (výchozí 200) je denní strop. Obojí hlídá webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts`; kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku a limity pokusů z jedné adresy (`lib/auth-limit.ts`). AI funguje jen s potvrzeným e-mailem a hlídá ji denní strop `AI_DAILY_LIMIT_PER_USER` (výchozí 15) a `AI_DAILY_LIMIT_TOTAL` (výchozí 300 za všechny) v tabulce `ai_usage` (`lib/ai-limit.ts`, den podle Europe/Prague); vyčerpání celkového stropu založí issue mezi zpětnou vazbou.

**E-maily k účtu:** české texty (`lib/auth-emails.ts`) posílá webhook na událost `send.magic_link` přes Cloudflare Email Service z `ucet@nutrimation.com` (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_EMAIL_TOKEN`; nejvýš 200 e-mailů denně). Neon Auth má stejný účet nastavený jako SMTP (`smtp.mx.cloudflare.net:465`), jinak potvrzovací odkazy neumí. Webhook `https://nutrimation.com/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*), přesměrování nenásleduje. Timeout má 10 s; opakované doručení stejné události druhý e-mail nepošle (`lib/webhook-once.ts`).

**Potvrzení zpětné vazby:** kdo do „Kdo jste“ napíše e-mail, dostane po založení issue potvrzení s jeho číslem ze `support@nutrimation.com` (`lib/feedback-confirm.ts`, stejné proměnné jako e-maily k účtu; nejvýš 100 denně na adresu, počítá se do společného stropu 200).

**Přehled testování:** `/prehled` ukáže účtům z `ADMIN_EMAILS` (jen s potvrzeným e-mailem) počty: účty, registrace po dnech, odkud lidé přišli, odlehčení, recepty, dovaření, palce a čerpání AI. Obsah receptů neukazuje.

**Smazání dat testerů:** `npm run db:wipe-testers` vypíše počty, s `-- --smazat` smaže. Účty, zpětná vazba a ukázkové recepty zůstanou. Předtím snapshot v Neonu.

**Zpětná vazba:** tlačítko „Zpětná vazba“ na každé stránce (i bez přihlášení), palec nahoru/dolů u navržených receptů a jednou za návštěvu „Povedlo se?“ po dovaření (`components/Feedback.tsx`). Ukládá se do tabulky `feedback` a s `FEEDBACK_GITHUB_TOKEN` (jen právo zakládat issues v jednom repu) i jako issue do `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `nutrimation`. Přikládá se stránka, verze (commit), účet, prohlížeč, okno, poslední chyba z konzole a jen počet položek ve spíži. Odkaz `?od=jmeno` se uloží do cookie a přidá se ke všemu, co ten člověk pošle; uloží se i k nově založenému účtu.

Prompty pro generování receptů jsou v `lib/llm/prompts.ts` a repo je veřejné. Kalorické hodnoty jsou odhady modelu.

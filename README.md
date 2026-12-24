# Nutrimation – odlehčené recepty

Mobilní webová appka (PWA), která **odlehčí jakýkoliv recept**: vložíte text, odkaz na stránku s receptem nebo fotku a AI vrátí týž recept ve zdravější verzi. Výsledek má „Savings Badge“ (ušetřené kcal na porci i na celý recept, procento úspory), tabulku náhrad s dopadem na chuť, srovnání bílkovin, tuků a sacharidů, výpočet „Malá změna, velká proměna“ (co úspora udělá za rok) a jedním klikem nákupní seznam. Vedlejší funkce v menu „Další“: rychlovka ze spíže (návrh receptů z toho, co je doma), spíž a vaření krok po kroku nahlas.

Dřív se appka jmenovala Jídly (kuchařka naruby); repo, Vercel projekt i databáze si název `jidly` ponechaly.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Anthropic API (Claude, strukturovaný výstup, streamovaný; u fotky obrázek ve zprávě), Web Speech API + Wake Lock v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

Vyzkoušení: na přihlašovací stránce tlačítko „Vyzkoušet jako kuchařka Jana“ (jedno kliknutí), ručně jméno `kuchařka Jana` nebo `demo` a heslo `demo`. Server demo jméno přeloží na demo účet `kucharka@jidly-demo.cz` a jeho skutečné heslo odvodí z `DATABASE_URL` (`lib/demo-account.ts`); účet se při prvním přihlášení založí sám, bez registrace. Původní účet `demo@jidly-demo.cz` s heslem z env `DEMO_PASSWORD` zůstává jako záloha.

Každý uživatel, který ještě nemá vlastní recepty, dostane po přihlášení jednou ukázková data (5 receptů, z toho 2 odlehčené, historie odlehčení, spíž, nákupní seznam; obsah `lib/demo-seed.ts`, datumy relativně k dnešku, zakládání `lib/demo-data.ts`, značka v tabulce `demo_seeded`). Demo účet je umí na stránce „O tomto demu“ tlačítkem „Přegenerovat demo data“ smazat a nahrát znovu. Automatické testy (`tests/`) databázi nepoužívají, takže v demu nic nezanechají.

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

## Demo

Stejný text je v appce na stránce „O tomto demu“ (`/o-demu`, odkaz z úvodní a přihlašovací stránky i po přihlášení).

Nutrimation odlehčí jakýkoliv recept: vložíte text, odkaz nebo fotku a dostanete zdravější verzi oblíbeného jídla s přehledem ušetřených kalorií, nutričními hodnotami a nákupním seznamem. Navíc umí navrhnout jídlo ze spíže a provést vařením nahlas.

**Role:** jedna, kuchařka (demo účet „kuchařka Jana“). Vidí odlehčené recepty s ušetřenými kaloriemi, statistiku úspor a nákupní seznam; navíc spíž, návrhy jídel a vaření nahlas. Každý uživatel vidí jen svá data.

**Co opravdu funguje**
- Odlehčení receptu (hlavní funkce): napíšete název jídla nebo vložíte text, odkaz na stránku s receptem či fotku a AI (Claude) vrátí týž recept v lehčí verzi. Z názvu se vezme běžná receptura.
- Savings Badge: ušetřené kalorie na porci i na celý recept a procento úspory.
- Tabulka náhrad s dopadem na chuť, srovnání surovin, bílkovin, tuků a sacharidů a postup odlehčené verze.
- „Malá změna, velká proměna“: kolik by úspora udělala za rok, když jídlo jíte 1–7× týdně.
- Volba počtu porcí s přepočtem surovin; suroviny i s množstvím jedním klikem do nákupního seznamu, stejné se sečtou; uložení do Mých receptů s filtrem „Jen odlehčené“ a souhrnem úspor.
- Historie: posledních 30 odlehčení se pamatuje samo, i neuložená; dají se znovu otevřít, uložit do Mých receptů nebo smazat.
- Sdílení receptu jako textu: na mobilu přes nabídku telefonu (WhatsApp a další), na počítači zkopírováním; příjemce nepotřebuje účet.
- Navíc (v menu Další): rychlovka ze spíže (návrh receptů z toho, co je doma), spíž, vaření krok po kroku nahlas s hlasovými povely a časovači.
- Tlačítko „Přegenerovat demo data“ vrátí demo účet do výchozího stavu.

**Co je simulované nebo zatím chybí**
- Data v demu jsou vymyšlená: ukázkové recepty (i dva odlehčené), historie, spíž a nákupní seznam se založí samy.
- Kalorie a živiny jsou odhady AI, ne vlastní nutriční databáze; ta zatím chybí.
- Odkaz funguje u veřejných stránek; některé weby automatické načtení blokují, pak pomůže vložit recept jako text.
- Nákupní seznam nejde odeslat do e-shopu, jen zkopírovat jako text.
- Veřejný odkaz na recept je zatím jen atrapa; recept jde poslat jako text.
- Spíž se neplní z účtenek; zatím chybí. Placená verze, limity receptů za měsíc a reklamy nejsou.
- Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome).
- Volání AI má denní strop, aby ukázka nic nestála navíc.

**Ukázka za pět minut**
1. Na úvodní stránce klikněte na „Vyzkoušet jako kuchařka Jana“.
2. V „Odlehčit“ klikněte na „Vložit ukázku“ a „Odlehčit“, nebo vložte odkaz na recept z webu či fotku z kuchařky.
3. Ukažte Savings Badge, tabulku náhrad, nutriční hodnoty a posuvník „Malá změna, velká proměna“.
4. Recept uložte a suroviny pošlete do Nákupu; v Mých receptech zapněte „Jen odlehčené“.
5. Navíc: u receptu spusťte „Vařit krok po kroku nahlas“ a řekněte „další“.

## Struktura

- `app/` – stránky (`odlehci` = hlavní, `kucharka` = Moje recepty, `nakup`, `dalsi`, `spiz`, `co-uvarim`, `varit/[id]`), server actions `app/actions.ts` (veškerá práce s daty, vždy jen data přihlášeného uživatele), `app/api/llm/*` (volání Claude), `app/api/health`
- `lib/llm/` – prompty, zod schémata, streamování (`anthropic.ts` na serveru, `client.ts` v prohlížeči), `normalize.ts`
- `lib/recipe-page.ts` – načtení receptu z odkazu (kontrola adresy, schema.org JSON-LD, jinak text stránky); `lib/image-resize.ts` – zmenšení fotky v prohlížeči; `lib/impact.ts` – úspora v procentech, orientační kg za rok, souhrn úspor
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

**Registrace a limity:** zaregistrovat se jde jen s e-mailem z `ALLOWED_EMAILS` (celé adresy nebo domény `@firma.cz`, čárkami; prázdné = nikdo, přihlášení existujících účtů funguje dál; kontrola v `app/api/auth/[...path]/route.ts`). Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`). Volání AI hlídá denní strop `AI_DAILY_LIMIT_PER_USER` (výchozí 30) a `AI_DAILY_LIMIT_TOTAL` (výchozí 300 za všechny uživatele) v tabulce `ai_usage` (`lib/ai-limit.ts`, den podle Europe/Prague).

**Zpětná vazba:** tlačítko „Zpětná vazba“ na každé stránce (i bez přihlášení), palec nahoru/dolů u navržených receptů a jednou za návštěvu „Povedlo se?“ po dovaření (`components/Feedback.tsx`). Ukládá se do tabulky `feedback` a s `FEEDBACK_GITHUB_TOKEN` (jen právo zakládat issues v jednom repu) i jako issue do `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `jidly`. Přikládá se stránka, verze (commit), účet, prohlížeč, okno, poslední chyba z konzole a jen počet položek ve spíži. Odkaz `?od=jmeno` se uloží do cookie a přidá se ke všemu, co ten člověk pošle.

Prompty pro generování receptů jsou v `lib/llm/prompts.ts` a repo je veřejné. Kalorické hodnoty jsou odhady modelu.

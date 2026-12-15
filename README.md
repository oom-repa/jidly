# Jídly – kuchařka naruby

Mobilní webová appka (PWA) se třemi funkcemi: **Co uvařím** (zadáš, co máš doma, Claude navrhne 3–5 receptů a vyznačí, co chybí; chybějící jedním klikem do nákupního seznamu), **Odlehči recept** (vložíš vlastní recept, dostaneš týž recept s méně kalorickými náhradami a tabulkou ušetřených kcal) a **režim vaření** (krok po kroku nahlas, hlasové povely „další / zpět / opakuj / ingredience“, časovače, obrazovka nezhasíná).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Anthropic API (Claude, strukturovaný výstup, streamovaný), Web Speech API + Wake Lock v prohlížeči. Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

Vyzkoušení: na přihlašovací stránce tlačítko „Vyzkoušet jako kuchařka Jana“ (jedno kliknutí), ručně jméno `kuchařka Jana` nebo `demo` a heslo `demo`. Server demo jméno přeloží na demo účet `kucharka@jidly-demo.cz` a jeho skutečné heslo odvodí z `DATABASE_URL` (`lib/demo-account.ts`); účet se při prvním přihlášení založí sám, bez registrace. Původní účet `demo@jidly-demo.cz` s heslem z env `DEMO_PASSWORD` zůstává jako záloha.

Každý uživatel, který ještě nemá vlastní recepty, dostane po přihlášení jednou ukázková data (3 recepty, spíž, nákupní seznam; obsah `lib/demo-seed.ts`, datumy relativně k dnešku, zakládání `lib/demo-data.ts`, značka v tabulce `demo_seeded`). Demo účet je umí na stránce „O tomto demu“ tlačítkem „Přegenerovat demo data“ smazat a nahrát znovu. Automatické testy (`tests/`) databázi nepoužívají, takže v demu nic nezanechají.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Kuchařky vycházejí z receptu, ne z toho, co má člověk doma. Kdo otevře lednici, neví, co z toho uvařit; kdo chce jíst lehčeji, nechce měnit oblíbené recepty; a při vaření má špinavé ruce a nemůže posouvat displej.

### Pro koho
Lidé, kteří vaří doma.

### Co má appka dělat
- Spíž: seznam „co mám doma“ s našeptávačem běžných surovin. Základní potraviny (sůl, olej, koření…) jsou nastavitelný seznam, který se k dotazům přidává sám.
- Co uvařím (jádro): ze spíže a předvoleb (porce, čas, typ jídla, dieta) vzniknou 3–5 receptů s ingrediencemi, označením, co chybí, kroky a odhadem kalorií. Recept jde uložit; chybějící suroviny jedním klikem do nákupního seznamu.
- Odlehči recept: vložím vlastní recept volným textem a dostanu původní a odlehčenou verzi vedle sebe, tabulku náhrad s odhadem ušetřených kalorií a poznámkou k chuti. Kalorie jsou odhady.
- Režim vaření bez rukou: jeden krok na obrazovku obřím písmem, čtení nahlas, hlasové povely další, zpět, opakuj, ingredience, velká tlačítka jako záloha, displej nezhasíná, časovače u kroků s časem.
- Moje kuchařka: uložené recepty, hledání, oblíbené.
- Jednoduchý nákupní seznam se zaškrtáváním.

### Co záměrně není v rozsahu
- Napojení na obchody a nákupní agenty (další fáze), fotky jídel, komunita a sdílení, přesná výživová databáze, platby, nativní appka.

### Hotovo, když
1. Naklikám spíž, dostanu recepty s vyznačením, co chybí, a chybějící hodím do nákupního seznamu.
2. Vložím vlastní recept a dostanu odlehčenou verzi s tabulkou náhrad a ušetřenými kaloriemi.
3. Spustím režim vaření: čte kroky nahlas, reaguje na „další“, časovač zazvoní, displej nezhasne.

### Kde je potenciál a co má prototyp ověřit
- „Co uvařím z toho, co mám“ i „přepiš recept na lehčí“ dnes zvládne každý chatbot zdarma a hotové appky existují. Samostatná kuchařka se těžko odliší a vydělává špatně.
- Hodnota je v propojení: zásoby doma, návrh receptu, co dochází, nákup. Ručně spíž nikdo dlouho nezadává.
- Živé směry: spíž plněná z účtenek s hlídáním trvanlivosti a rodinné plánování jídel s nákupním seznamem napojeným na obchody s potravinami. Obojí patří spíš k nákupnímu asistentovi než k samostatné kuchařce.
- Ověřit: dává spojení zásob, návrhu a nákupu víc než obecný chatbot?

### Rizika a hranice
- Prompty pro recepty jsou ve veřejném repu.
- Volání AI něco stojí; hlídat limity.
- Hlasové ovládání a čtení závisí na podpoře v prohlížeči.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Demo

Stejný text je v appce na stránce „O tomto demu“ (`/o-demu`, odkaz z úvodní a přihlašovací stránky i po přihlášení).

Jídly jsou kuchařka naruby: místo hledání receptu začnete tím, co máte doma. Appka z toho navrhne jídla, chybějící suroviny dá do nákupního seznamu, umí odlehčit vlastní recept a u plotny vás provede hlasem.

**Role:** jedna, kuchařka (demo účet „kuchařka Jana“). Vidí spíž s pár surovinami, uložené recepty, nákupní seznam a návrhy jídel z toho, co je doma. Každý uživatel vidí jen svá data.

**Co opravdu funguje**
- Spíž: přidávání a odebírání surovin s našeptávačem, nastavitelné základní potraviny (sůl, olej…).
- Co uvařím: skutečné návrhy receptů od AI (Claude) podle spíže a předvoleb, s vyznačením, co chybí.
- Odlehči recept: AI přepíše vložený recept na lehčí a ukáže tabulku náhrad s ušetřenými kaloriemi.
- Režim vaření: čtení nahlas, hlasové povely „další / zpět / opakuj / ingredience“, časovače, displej nezhasíná.
- Kuchařka (uložené recepty, hledání, oblíbené) a nákupní seznam se zaškrtáváním.
- Smyčka zásob: koupené z nákupu jedním klikem do spíže, po dovaření odebrání toho, co došlo.
- Tlačítko „Přegenerovat demo data“ vrátí demo účet do výchozího stavu.

**Co je simulované nebo zatím chybí**
- Data v demu jsou vymyšlená: ukázkové recepty, spíž a nákupní seznam se založí samy.
- Kalorie jsou odhady AI, ne výživová databáze.
- Nákupní seznam nejde odeslat do obchodu, jen zkopírovat jako text (napojení na obchody zatím chybí).
- Spíž se neplní z účtenek a nehlídá trvanlivost; zatím chybí.
- Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome; v Safari a Firefoxu hlasové povely nemusí fungovat).
- Volání AI má denní strop, aby ukázka nic nestála navíc.

**Ukázka za pět minut**
1. Na úvodní stránce klikněte na „Vyzkoušet jako kuchařka Jana“.
2. Ve Spíži přidejte pár surovin, pak v „Co uvařím“ nechte navrhnout recepty a chybějící suroviny pošlete do nákupu.
3. V Nákupu odškrtněte položky a tlačítkem „Do spíže“ je přesuňte domů.
4. Recept uložte a spusťte „Vařit“: řekněte „další“, spusťte časovač; na konci odeberte ze spíže, co došlo.
5. V „Odlehči“ vložte vlastní recept a ukažte tabulku náhrad.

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

**Registrace a limity:** zaregistrovat se jde jen s e-mailem z `ALLOWED_EMAILS` (celé adresy nebo domény `@firma.cz`, čárkami; prázdné = nikdo, přihlášení existujících účtů funguje dál; kontrola v `app/api/auth/[...path]/route.ts`). Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`). Volání AI hlídá denní strop `AI_DAILY_LIMIT_PER_USER` (výchozí 30) a `AI_DAILY_LIMIT_TOTAL` (výchozí 300 za všechny uživatele) v tabulce `ai_usage` (`lib/ai-limit.ts`, den podle Europe/Prague).

**Zpětná vazba:** tlačítko „Zpětná vazba“ na každé stránce (i bez přihlášení), palec nahoru/dolů u navržených receptů a jednou za návštěvu „Povedlo se?“ po dovaření (`components/Feedback.tsx`). Ukládá se do tabulky `feedback` a s `FEEDBACK_GITHUB_TOKEN` (jen právo zakládat issues v jednom repu) i jako issue do `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `jidly`. Přikládá se stránka, verze (commit), účet, prohlížeč, okno, poslední chyba z konzole a jen počet položek ve spíži. Odkaz `?od=jmeno` se uloží do cookie a přidá se ke všemu, co ten člověk pošle.

Prompty pro generování receptů jsou v `lib/llm/prompts.ts` a repo je veřejné. Kalorické hodnoty jsou odhady modelu.

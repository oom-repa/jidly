import type { Metadata } from "next";
import Link from "next/link";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { RegenerateDemoButton } from "@/components/RegenerateDemo";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, isDemoEmail } from "@/lib/demo-account-public";

export const metadata: Metadata = { title: "O tomto demu" };

// Stejný text je v README, sekce „Demo“. Při změně upravit obojí.
const WORKS = [
  "Spíž: přidávání a odebírání surovin s našeptávačem, nastavitelné základní potraviny (sůl, olej…).",
  "Co uvařím: skutečné návrhy receptů od AI (Claude) podle spíže a předvoleb, s vyznačením, co chybí.",
  "Odlehči recept: AI přepíše vložený recept na lehčí a ukáže tabulku náhrad s ušetřenými kaloriemi.",
  "Režim vaření: čtení nahlas, hlasové povely „další / zpět / opakuj / ingredience“, časovače, displej nezhasíná.",
  "Kuchařka (uložené recepty, hledání, oblíbené) a nákupní seznam se zaškrtáváním.",
  "Smyčka zásob: koupené z nákupu jedním klikem do spíže, po dovaření odebrání toho, co došlo.",
  "Tlačítko „Přegenerovat demo data“ vrátí demo účet do výchozího stavu.",
];

const SIMULATED = [
  "Data v demu jsou vymyšlená: ukázkové recepty, spíž a nákupní seznam se založí samy.",
  "Kalorie jsou odhady AI, ne výživová databáze.",
  "Nákupní seznam nejde odeslat do obchodu, jen zkopírovat jako text (napojení na obchody zatím chybí).",
  "Spíž se neplní z účtenek a nehlídá trvanlivost; zatím chybí.",
  "Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome; v Safari a Firefoxu hlasové povely nemusí fungovat).",
  "Volání AI má denní strop, aby ukázka nic nestála navíc.",
];

const STEPS = [
  "Na úvodní stránce klikněte na „Vyzkoušet jako kuchařka Jana“.",
  "Ve Spíži přidejte pár surovin, pak v „Co uvařím“ nechte navrhnout recepty a chybějící suroviny pošlete do nákupu.",
  "V Nákupu odškrtněte položky a tlačítkem „Do spíže“ je přesuňte domů.",
  "Recept uložte a spusťte „Vařit“: řekněte „další“, spusťte časovač; na konci odeberte ze spíže, co došlo.",
  "V „Odlehči“ vložte vlastní recept a ukažte tabulku náhrad.",
];

export default async function AboutDemoPage() {
  const user = await currentUser();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 py-8">
      <header>
        <Link href={user ? "/co-uvarim" : "/"} className="text-muted text-sm underline">
          ← {user ? "Zpět do appky" : "Úvodní stránka"}
        </Link>
        <h1 className="h1 mt-3">O tomto demu</h1>
        <p className="mt-2">
          Jídly jsou kuchařka naruby: místo hledání receptu začnete tím, co máte doma. Appka z toho navrhne jídla, chybějící
          suroviny dá do nákupního seznamu, umí odlehčit vlastní recept a u plotny vás provede hlasem.
        </p>
      </header>

      <section className="card">
        <h2 className="text-lg font-black">Role</h2>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <b>{a.role}</b> ({a.login}): {a.sees}
            </li>
          ))}
        </ul>
        <p className="text-muted mt-2 text-sm">Appka má jen jeden typ uživatele, kdo vaří doma; každý vidí jen svá data.</p>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Co opravdu funguje</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Co je simulované nebo zatím chybí</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {SIMULATED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Ukázka za pět minut</h2>
        <ol className="mt-2 list-decimal pl-5 text-sm">
          {STEPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      {user && isDemoEmail(user.email) && (
        <section className="card flex flex-col gap-2">
          <h2 className="text-lg font-black">Vrátit demo do výchozího stavu</h2>
          <p className="text-muted text-sm">
            Smaže recepty, spíž a nákupní seznam demo účtu a nahraje výchozí ukázku znovu, s daty k dnešku.
          </p>
          <RegenerateDemoButton />
        </section>
      )}

      {!user && (
        <section className="card">
          <DemoLoginButtons />
        </section>
      )}
    </main>
  );
}

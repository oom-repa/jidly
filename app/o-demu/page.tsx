import type { Metadata } from "next";
import Link from "next/link";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { RegenerateDemoButton } from "@/components/RegenerateDemo";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, isDemoEmail } from "@/lib/demo-account-public";

export const metadata: Metadata = { title: "O tomto demu" };

// Stejný text je v README, sekce „Demo“. Při změně upravit obojí.
const WORKS = [
  "Odlehčení receptu (hlavní funkce): napíšete název jídla nebo vložíte text, odkaz na stránku s receptem či fotku a AI (Claude) vrátí týž recept v lehčí verzi. Z názvu se vezme běžná receptura.",
  "Savings Badge: ušetřené kalorie na porci i na celý recept a procento úspory.",
  "Tabulka náhrad s dopadem na chuť, srovnání surovin, bílkovin, tuků a sacharidů a postup odlehčené verze.",
  "„Malá změna, velká proměna“: kolik by úspora udělala za rok, když jídlo jíte 1–7× týdně.",
  "Volba počtu porcí s přepočtem surovin; suroviny i s množstvím jedním klikem do nákupního seznamu, stejné se sečtou; uložení do Mých receptů s filtrem „Jen odlehčené“ a souhrnem úspor.",
  "Historie: posledních 30 odlehčení se pamatuje samo, i neuložená; dají se znovu otevřít, uložit do Mých receptů nebo smazat.",
  "Sdílení receptu jako textu: na mobilu přes nabídku telefonu (WhatsApp a další), na počítači zkopírováním; příjemce nepotřebuje účet.",
  "Navíc (v menu Další): rychlovka ze spíže (návrh receptů z toho, co je doma), spíž, vaření krok po kroku nahlas s hlasovými povely a časovači.",
  "Tlačítko „Přegenerovat demo data“ vrátí demo účet do výchozího stavu.",
];

const SIMULATED = [
  "Data v demu jsou vymyšlená: ukázkové recepty (i dva odlehčené), historie, spíž a nákupní seznam se založí samy.",
  "Kalorie a živiny jsou odhady AI, ne vlastní nutriční databáze; ta zatím chybí.",
  "Odkaz funguje u veřejných stránek; některé weby automatické načtení blokují, pak pomůže vložit recept jako text.",
  "Nákupní seznam nejde odeslat do e-shopu, jen zkopírovat jako text.",
  "Veřejný odkaz na recept je zatím jen atrapa; recept jde poslat jako text.",
  "Spíž se neplní z účtenek; zatím chybí. Placená verze, limity receptů za měsíc a reklamy nejsou.",
  "Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome).",
  "Volání AI má denní strop, aby ukázka nic nestála navíc.",
];

const STEPS = [
  "Na úvodní stránce klikněte na „Vyzkoušet jako kuchařka Jana“.",
  "V „Odlehčit“ klikněte na „Vložit ukázku“ a „Odlehčit“, nebo vložte odkaz na recept z webu či fotku z kuchařky.",
  "Ukažte Savings Badge, tabulku náhrad, nutriční hodnoty a posuvník „Malá změna, velká proměna“.",
  "Recept uložte a suroviny pošlete do Nákupu; v Mých receptech zapněte „Jen odlehčené“.",
  "Navíc: u receptu spusťte „Vařit krok po kroku nahlas“ a řekněte „další“.",
];

export default async function AboutDemoPage() {
  const user = await currentUser();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 py-8">
      <header>
        <Link href={user ? "/odlehci" : "/"} className="text-muted text-sm underline">
          ← {user ? "Zpět do appky" : "Úvodní stránka"}
        </Link>
        <h1 className="h1 mt-3">O tomto demu</h1>
        <p className="mt-2">
          Nutrimation odlehčí jakýkoliv recept: vložíte text, odkaz nebo fotku a dostanete zdravější verzi oblíbeného jídla
          s přehledem ušetřených kalorií, nutričními hodnotami a nákupním seznamem. Navíc umí navrhnout jídlo ze spíže
          a provést vařením nahlas.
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
            Smaže recepty, historii odlehčení, spíž a nákupní seznam demo účtu a nahraje výchozí ukázku znovu, s daty k dnešku.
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

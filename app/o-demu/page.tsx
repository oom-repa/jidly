import type { Metadata } from "next";
import Link from "next/link";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { RegenerateDemoButton } from "@/components/RegenerateDemo";
import { currentUser } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo-account-public";

export const metadata: Metadata = { title: "O testovací verzi" };

// Stejný text je v README, sekce „Testovací verze“. Při změně upravit obojí.
const TRY = [
  "Založte si účet. Pro začátek v něm najdete pár ukázkových receptů.",
  "V „Odlehčit“ vložte vlastní recept jako text, potom zkuste odkaz z webu a fotku z kuchařky.",
  "Podívejte se na ušetřené kalorie a tabulku náhrad. Uvařili byste to takhle?",
  "Recept uložte a suroviny pošlete do Nákupu.",
  "Uvařte ho, třeba krok po kroku nahlas, a po dovaření dejte palec nahoru, nebo dolů.",
];

const WORKS = [
  "Odlehčení receptu (hlavní funkce): napíšete název jídla nebo vložíte text, odkaz či fotku a AI (Claude) vrátí týž recept v lehčí verzi. Z názvu se vezme běžná receptura.",
  "Savings Badge: ušetřené kalorie na porci i na celý recept a procento úspory.",
  "Tabulka náhrad s dopadem na chuť, srovnání surovin, bílkovin, tuků a sacharidů a postup odlehčené verze.",
  "„Malá změna, velká proměna“: kolik by úspora udělala za rok, když jídlo jíte 1–7× týdně.",
  "Volba počtu porcí s přepočtem surovin, suroviny jedním klikem do nákupního seznamu, uložení do Mých receptů.",
  "Historie: posledních 30 odlehčení se pamatuje samo, i neuložená.",
  "Sdílení receptu jako textu; příjemce nepotřebuje účet.",
  "Navíc (v menu Další): rychlovka ze spíže, spíž a vaření krok po kroku nahlas.",
];

const MISSING = [
  "Kalorie a živiny jsou odhady AI, vlastní nutriční databáze zatím chybí.",
  "Některé weby automatické načtení odkazu blokují, pak pomůže vložit recept jako text.",
  "Nákupní seznam nejde odeslat do e-shopu, jen zkopírovat jako text.",
  "Veřejný odkaz na recept je zatím jen atrapa; recept jde poslat jako text.",
  "Spíž se neplní z účtenek. Placená verze a reklamy nejsou.",
  "Hlas a čtení nahlas závisí na prohlížeči (nejlépe Chrome).",
  "AI má denní strop na účet i na celou appku. Když se vyčerpá, funguje zase další den.",
];

export default async function AboutDemoPage() {
  const user = await currentUser();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 py-8">
      <header>
        <Link href={user ? "/odlehci" : "/"} className="text-muted text-sm underline">
          ← {user ? "Zpět do appky" : "Úvodní stránka"}
        </Link>
        <h1 className="h1 mt-3">O testovací verzi</h1>
        <p className="mt-2">
          Nutrimation odlehčí jakýkoliv recept: vložíte text, odkaz nebo fotku a dostanete zdravější verzi oblíbeného jídla
          s přehledem ušetřených kalorií, nutričními hodnotami a nákupním seznamem. Navíc umí navrhnout jídlo ze spíže
          a provést vařením nahlas.
        </p>
      </header>

      <section className="card bg-butter-soft text-sm">
        <h2 className="text-lg font-black">Testovací provoz</h2>
        <p className="mt-2">
          Appka se teprve zkouší. Může být chvíli nedostupná a data můžeme kdykoliv smazat, důležité recepty si proto nechte i jinde.
          Chyby a nápady pište přes tlačítko <b>Zpětná vazba</b> na pravém okraji každé stránky. Každý účet vidí jen svá data;
          ukázkový účet je společný a každou noc se vrací do výchozího stavu.
        </p>
        <Link href="/udaje" className="mt-2 inline-block font-bold underline">
          Co se ukládá a kam se to posílá
        </Link>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Co vyzkoušet</h2>
        <ol className="mt-2 list-decimal pl-5 text-sm">
          {TRY.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Co funguje</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="text-lg font-black">Co zatím chybí</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {MISSING.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      {user && isDemoEmail(user.email) && (
        <section className="card flex flex-col gap-2">
          <h2 className="text-lg font-black">Vrátit ukázkový účet do výchozího stavu</h2>
          <p className="text-muted text-sm">
            Smaže recepty, historii odlehčení, spíž a nákupní seznam ukázkového účtu a nahraje výchozí ukázku znovu, s daty k dnešku.
          </p>
          <RegenerateDemoButton />
        </section>
      )}

      {!user && (
        <section className="card flex flex-col gap-3">
          <Link href="/auth/sign-up" className="btn-primary">
            Založit účet
          </Link>
          <DemoLoginButtons />
        </section>
      )}
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { LogoMark } from "@/components/Logo";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: { absolute: "Nutrimation – odlehčené recepty" } };

// Veřejná úvodní stránka; přihlášeného rovnou pošle na odlehčení receptu.
export default async function Home() {
  if (await currentUser()) redirect("/odlehci");
  return <Landing />;
}

const STEPS = [
  { n: 1, title: "Vložte recept", text: "Text, odkaz nebo jednoduše fotku receptu. Jakýkoliv formát." },
  { n: 2, title: "AI ho během chvilky rozebere", text: "Najde lehčí alternativy surovin a upraví postup, aby chuť zůstala." },
  { n: 3, title: "Získáte zdravější verzi", text: "S odznakem ušetřených kalorií, nutričními hodnotami a nákupním seznamem." },
];

const EXTRAS = [
  { emoji: "🥕", title: "Rychlovka ze spíže", text: "Co uvařit z toho, co máte doma." },
  { emoji: "🔊", title: "Vaření nahlas", text: "Čte kroky a poslouchá na „další“." },
  { emoji: "🛒", title: "Nákupní seznam", text: "Suroviny odlehčené verze jedním klikem." },
];

const COMPARE = [
  ["Kdy pomáhá", "Až po jídle: zapisujete, co jste snědli", "Před vařením: upraví recept"],
  ["Oblíbená jídla", "Musíte je sami měnit nebo vynechat", "Zůstávají, mění se jen složení"],
  ["Výstup", "Součty kalorií", "Lehčí recept, úspora kalorií, nákup"],
];

function Landing() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-5 py-10">
      <header className="text-center">
        <LogoMark size={88} className="mx-auto mb-2" />
        <p className="bg-butter-soft mx-auto mb-2 w-fit rounded-full px-3 py-1 text-xs font-extrabold">Testovací verze</p>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Nutrimation</h1>
        <p className="mt-3 text-2xl font-black">Odlehčíme jakýkoliv recept.</p>
        <p className="text-muted mx-auto mt-2 max-w-xl">
          Vložte svůj oblíbený recept a AI vám vrátí jeho zdravější verzi: stejné jídlo, chytřejší suroviny, méně kalorií. Bez
          diet a bez vzdání se toho, co máte rádi.
        </p>
        <p className="mx-auto mt-3 max-w-xl text-sm font-bold">
          Zkoušíme to s prvními lidmi. Založte si účet, vložte vlastní recept a napište nám, co nesedí.
        </p>
        <div className="mx-auto mt-6 flex max-w-md flex-col gap-3">
          <Link href="/auth/sign-up" className="btn-primary">
            Založit účet
          </Link>
          <DemoLoginButtons />
          <p className="text-sm">
            Už účet máte?{" "}
            <Link href="/auth/sign-in" className="font-bold underline">
              Přihlaste se
            </Link>
          </p>
        </div>
      </header>

      <section aria-label="Ukázka výsledku" className="card from-basil-soft to-peach-soft bg-gradient-to-br">
        <p className="label">Ukázka: smetanové kuřecí penne</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-basil text-5xl font-black leading-none">−225 kcal</p>
            <p className="text-sm font-bold">na porci · 890 → 665 kcal · o 25 % méně</p>
          </div>
          <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold" aria-hidden>
            🏅 Savings Badge
          </span>
        </div>
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          <li>
            <b>250 ml 30% smetany</b> → <b className="text-basil">250 ml 12% smetany</b>
          </li>
          <li>
            <b>50 g másla</b> → <b className="text-basil">1 lžíce olivového oleje</b>
          </li>
          <li>
            <b>100 g parmazánu</b> → <b className="text-basil">50 g parmazánu, víc bylinek</b>
          </li>
        </ul>
        <p className="text-muted mt-2 text-xs">Ukázková čísla; v appce jsou odhady AI pro váš recept.</p>
      </section>

      <section aria-label="Jak to funguje">
        <h2 className="mb-3 text-center text-2xl font-black">Jak Nutrimation funguje</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="card">
              <p className="text-tomato text-4xl font-black">{s.n}</p>
              <h3 className="mt-1 text-lg font-black">{s.title}</h3>
              <p className="text-muted mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Malá změna, velká proměna" className="card text-center">
        <h2 className="text-2xl font-black">Malá změna, velká proměna</h2>
        <p className="text-muted mx-auto mt-1 max-w-lg">
          Úspora kolem 300 kcal denně, bez radikální diety a bez vzdání se oblíbených jídel, znamená za rok přibližně
        </p>
        <p className="text-basil mt-2 text-6xl font-black">−10 kg</p>
        <p className="text-muted mt-1 text-xs">Orientační hodnota, ne lékařská předpověď.</p>
      </section>

      <section aria-label="Srovnání s deníky kalorií" className="card overflow-x-auto">
        <h2 className="mb-2 text-xl font-black">Ne další deník kalorií</h2>
        <table className="w-full min-w-[30rem] text-sm">
          <thead>
            <tr className="text-muted border-line border-b text-left text-xs uppercase">
              <th className="py-2 pr-2"></th>
              <th className="py-2 pr-2">Kalorické deníky</th>
              <th className="text-tomato py-2">Nutrimation</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map(([k, a, b]) => (
              <tr key={k} className="border-line border-b last:border-0">
                <td className="py-2 pr-2 font-bold">{k}</td>
                <td className="text-muted py-2 pr-2">{a}</td>
                <td className="py-2 font-bold">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Navíc">
        <h2 className="text-muted mb-2 text-center text-sm font-extrabold uppercase">A k tomu navíc</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {EXTRAS.map((f) => (
            <div key={f.title} className="card py-3">
              <p className="font-black">
                <span aria-hidden>{f.emoji}</span> {f.title}
              </p>
              <p className="text-muted text-sm">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-muted flex justify-center gap-4 text-sm">
        <Link href="/o-demu" className="underline">
          O testovací verzi
        </Link>
        <Link href="/udaje" className="underline">
          Zpracování údajů
        </Link>
      </footer>
    </main>
  );
}

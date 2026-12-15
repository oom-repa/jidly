import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: { absolute: "Jídly – kuchařka naruby" } };

// Veřejná úvodní stránka; přihlášeného rovnou pošle do appky.
export default async function Home() {
  if (await currentUser()) redirect("/co-uvarim");
  return <Landing />;
}

const FEATURES = [
  {
    emoji: "🥕",
    title: "Co uvařím",
    text: "Naklikáte, co máte doma, a dostanete 3–5 receptů. Co chybí, je vyznačené a jedním klikem jde do nákupního seznamu.",
  },
  {
    emoji: "🪶",
    title: "Odlehči recept",
    text: "Vložíte svůj oblíbený recept a dostanete ho lehčí: tabulka náhrad, odhad ušetřených kalorií a poznámka k chuti.",
  },
  {
    emoji: "🔊",
    title: "Vaření nahlas",
    text: "Krok po kroku obřím písmem, čte nahlas a poslouchá na „další“, „zpět“ a „opakuj“. Časovače a displej, který nezhasne.",
  },
];

function Landing() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-5 py-10">
      <header className="text-center">
        <div className="bg-tomato mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl text-4xl shadow-[0_6px_0_0_var(--tomato-dark)]">
          🍲
        </div>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Jídly</h1>
        <p className="mt-2 text-xl font-bold">Kuchařka naruby: začíná tím, co máte doma.</p>
        <p className="text-muted mx-auto mt-2 max-w-xl">
          Spíž, návrh receptu a nákupní seznam na jednom místě. A u plotny vás appka provede hlasem, bez mastných otisků na displeji.
        </p>
        <div className="mx-auto mt-6 flex max-w-md flex-col gap-3">
          <DemoLoginButtons compact />
          <div className="flex gap-3">
            <Link href="/auth/sign-up" className="btn-secondary flex-1">
              Registrace
            </Link>
            <Link href="/auth/sign-in" className="btn-secondary flex-1">
              Přihlásit se
            </Link>
          </div>
        </div>
      </header>

      <section aria-label="Co appka umí" className="grid gap-3 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card">
            <p className="text-3xl" aria-hidden>
              {f.emoji}
            </p>
            <h2 className="mt-2 text-lg font-black">{f.title}</h2>
            <p className="text-muted mt-1 text-sm">{f.text}</p>
          </div>
        ))}
      </section>

      <section aria-label="Ukázka výsledku" className="card">
        <p className="label">Ukázka: máte doma brambory, vejce, cibuli a mléko</p>
        <h2 className="text-xl font-black">Bramboráky podle babičky</h2>
        <p className="text-muted text-sm">4 porce · 45 min · ~480 kcal na porci</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {["brambory", "vejce", "cibule"].map((n) => (
            <li key={n} className="chip border-basil text-basil">
              ✓ {n}
            </li>
          ))}
          {["majoránka", "česnek"].map((n) => (
            <li key={n} className="chip border-tomato text-tomato-dark">
              chybí: {n}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-bold">→ „Přidat chybějící do nákupu“ a z nákupu zpátky do spíže.</p>
      </section>

      <footer className="text-muted flex justify-center gap-4 text-sm">
        <Link href="/o-demu" className="underline">
          O tomto demu
        </Link>
      </footer>
    </main>
  );
}

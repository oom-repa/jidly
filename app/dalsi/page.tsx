import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Další funkce" };

// Vedlejší funkce Nutrimation. Hlavní je odlehčení receptu, tyhle jsou „navíc“.
const MORE = [
  {
    href: "/co-uvarim",
    emoji: "🥕",
    title: "Rychlovka ze spíže",
    text: "Co uvařit z toho, co máte doma: 3–5 receptů, chybějící suroviny jedním klikem do nákupu.",
  },
  {
    href: "/spiz",
    emoji: "🧺",
    title: "Spíž",
    text: "Co máte doma. Z nákupu se sem koupené přesune samo, po vaření odeberete, co došlo.",
  },
  {
    href: "/kucharka",
    emoji: "🔊",
    title: "Vaření nahlas",
    text: "U každého receptu tlačítko „Vařit krok po kroku nahlas“: čte kroky, poslouchá na „další“, hlídá časovače.",
  },
  {
    href: "/kucharka/novy",
    emoji: "✍️",
    title: "Vlastní recept",
    text: "Ručně založený recept, třeba ten, který odlehčíte později.",
  },
  {
    href: "/ucet",
    emoji: "👤",
    title: "Účet",
    text: "Přihlášený e-mail, změna hesla, odhlášení, smazání dat nebo účtu.",
  },
];

export default function MorePage() {
  return (
    <>
      <PageHeader title="Další funkce" subtitle="Hlavní je odlehčení receptů. Tohle je navíc." />
      <ul className="flex flex-col gap-3">
        {MORE.map((m) => (
          <li key={m.href}>
            <Link href={m.href} className="card flex items-start gap-3 hover:border-tomato">
              <span className="text-3xl" aria-hidden>
                {m.emoji}
              </span>
              <span>
                <span className="block text-lg font-black">{m.title}</span>
                <span className="text-muted text-sm">{m.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-muted mt-6 flex justify-center gap-4 text-sm">
        <Link href="/o-demu" className="underline">
          O testovací verzi
        </Link>
        <Link href="/udaje" className="underline">
          Zpracování údajů
        </Link>
      </p>
    </>
  );
}

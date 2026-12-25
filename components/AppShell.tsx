"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { isDemoEmail } from "@/lib/demo-account-public";
import { useRepo } from "@/lib/repo/provider";
import { Logo } from "./Logo";
import { IconBook, IconCart, IconFeather, IconMore } from "./Icons";

// Hlavní je odlehčení receptu; spíž, návrhy ze spíže a vaření nahlas jsou vedlejší funkce pod „Další“.
const NAV = [
  { href: "/odlehci", label: "Odlehčit", Icon: IconFeather, also: [] as string[] },
  { href: "/kucharka", label: "Moje recepty", Icon: IconBook, also: [] },
  { href: "/nakup", label: "Nákup", Icon: IconCart, also: [] },
  { href: "/dalsi", label: "Další", Icon: IconMore, also: ["/spiz", "/co-uvarim", "/ucet"] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useRepo();
  // Bez přihlášení (úvodní stránka, O testovací verzi) a při vaření bez spodní navigace.
  const fullscreen = !user || pathname.startsWith("/varit/") || pathname.startsWith("/auth/");

  if (fullscreen) return <>{children}</>;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <main className="flex-1 px-4 pt-2 pb-28 sm:px-6">
        {isDemoEmail(user.email) && (
          <p className="bg-butter-soft mb-2 rounded-2xl px-4 py-2 text-sm" data-testid="demo-banner">
            Sdílený ukázkový účet, nevkládejte nic osobního.{" "}
            <Link href="/auth/sign-up" className="font-bold underline">
              Vlastní účet si založíte zde.
            </Link>
          </p>
        )}
        {pathname !== "/o-demu" && (
          <div className="mb-1 flex items-center justify-between pt-1">
            <Link href="/odlehci" aria-label="Nutrimation – odlehčit recept">
              <Logo size={28} />
            </Link>
            <Link href="/o-demu" className="bg-butter-soft rounded-full px-3 py-1 text-xs font-extrabold" data-testid="test-badge">
              Testovací verze
            </Link>
          </div>
        )}
        {children}
      </main>
      <nav
        aria-label="Hlavní navigace"
        className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur supports-[backdrop-filter]:bg-surface/80"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-4">
          {NAV.map(({ href, label, Icon, also }) => {
            const active = [href, ...also].some((h) => pathname === h || pathname.startsWith(h + "/"));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-extrabold ${
                    active ? "text-tomato" : "text-muted hover:text-ink"
                  }`}
                >
                  <span
                    className={`rounded-full px-4 py-1 transition ${active ? "bg-tomato/10" : ""}`}
                  >
                    <Icon width={24} height={24} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useRepo } from "@/lib/repo/provider";
import { IconBook, IconCart, IconFeather, IconPantry, IconPot } from "./Icons";

const NAV = [
  { href: "/spiz", label: "Spíž", Icon: IconPantry },
  { href: "/co-uvarim", label: "Co uvařím", Icon: IconPot },
  { href: "/odlehci", label: "Odlehči", Icon: IconFeather },
  { href: "/kucharka", label: "Kuchařka", Icon: IconBook },
  { href: "/nakup", label: "Nákup", Icon: IconCart },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { loading } = useRepo();
  const fullscreen = pathname.startsWith("/varit/") || pathname === "/login";

  if (fullscreen) return <>{children}</>;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <main className="flex-1 px-4 pt-4 pb-28 sm:px-6">
        {loading ? <p className="text-muted animate-pulse p-6 text-center">Načítám…</p> : children}
      </main>
      <nav
        aria-label="Hlavní navigace"
        className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur supports-[backdrop-filter]:bg-surface/80"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV.map(({ href, label, Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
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

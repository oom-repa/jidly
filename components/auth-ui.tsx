import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/Logo";

/** Společný rámec stránek /auth/*. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <LogoMark size={72} className="mx-auto mb-2" />
        <p className="h1">Nutrimation</p>
        <p className="text-muted mt-1">Oblíbená jídla, méně kalorií</p>
        <p className="bg-butter-soft mx-auto mt-3 w-fit rounded-full px-3 py-1 text-xs font-extrabold">Testovací verze</p>
      </div>
      {children}
      <nav className="text-muted mt-4 flex justify-center gap-4 text-sm">
        <Link href="/o-demu" className="underline">
          O testovací verzi
        </Link>
        <Link href="/udaje" className="underline">
          Zpracování údajů
        </Link>
      </nav>
    </main>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="text-danger text-sm font-semibold" role="alert">
      {children}
    </p>
  );
}

export function PasswordField({ name, label, isNew = false }: { name: string; label: string; isNew?: boolean }) {
  return (
    <label>
      <span className="label">{label}</span>
      <input
        name={name}
        type="password"
        required
        minLength={isNew ? 8 : undefined}
        maxLength={128}
        autoComplete={isNew ? "new-password" : "current-password"}
        className="input"
      />
    </label>
  );
}

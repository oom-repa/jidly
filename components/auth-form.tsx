"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account-public";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <div className="bg-tomato mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl text-4xl shadow-[0_6px_0_0_var(--tomato-dark)]">
          🍲
        </div>
        <h1 className="h1">Jídly</h1>
        <p className="text-muted mt-1">Kuchařka naruby</p>
      </div>
      {mode === "sign-in" && (
        <section className="card mb-4 flex flex-col gap-2" aria-label="Vyzkoušet demo">
          <h2 className="text-xl font-extrabold">Vyzkoušet bez registrace</h2>
          <DemoLoginButtons />
        </section>
      )}
      <form onSubmit={submit} className="card flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">{mode === "sign-up" ? "Registrace" : "Přihlášení vlastním účtem"}</h2>
        {mode === "sign-up" && (
          <label>
            <span className="label">Jméno</span>
            <input name="name" required autoComplete="name" className="input" />
          </label>
        )}
        <label>
          <span className="label">{mode === "sign-up" ? "E-mail" : "E-mail nebo demo jméno"}</span>
          <input
            name="email"
            type={mode === "sign-up" ? "email" : "text"}
            inputMode={mode === "sign-up" ? "email" : "text"}
            required
            autoComplete={mode === "sign-up" ? "email" : "username"}
            autoCapitalize="none"
            className="input"
          />
        </label>
        <label>
          <span className="label">{mode === "sign-up" ? "Heslo (aspoň 8 znaků)" : "Heslo"}</span>
          <input
            name="password"
            type="password"
            minLength={mode === "sign-up" ? 8 : undefined}
            required
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            className="input"
          />
        </label>
        {error && (
          <p className="text-danger text-sm font-semibold" role="alert">
            {error}
          </p>
        )}
        <button disabled={pending} className="btn-primary mt-1">
          {pending ? "Moment…" : mode === "sign-up" ? "Založit účet" : "Přihlásit se"}
        </button>
        {mode === "sign-in" && (
          <p className="text-muted text-center text-xs">
            Demo i ručně: jméno „{DEMO_ACCOUNTS[0].login}“, heslo „{DEMO_PASSWORD_INPUT}“.
          </p>
        )}
        <Link href={mode === "sign-up" ? "/auth/sign-in" : "/auth/sign-up"} className="text-muted text-center text-sm">
          {mode === "sign-up" ? "Už mám účet – přihlásit" : "Nemám účet – registrace"}
        </Link>
      </form>
      <Link href="/o-demu" className="text-muted mt-4 text-center text-sm underline">
        O tomto demu
      </Link>
    </main>
  );
}

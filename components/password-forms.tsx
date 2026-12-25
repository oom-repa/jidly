"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthFrame, FormError, PasswordField } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";
import { authErrorText } from "@/lib/auth-errors";

/** Zapomenuté heslo: pošle odkaz. Schválně neprozradí, jestli účet existuje. */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/auth/reset-password` });
      if (error) throw error;
      setSentTo(email);
    } catch (e) {
      setError(authErrorText(e));
    }
    setPending(false);
  }

  return (
    <AuthFrame>
      {sentTo ? (
        <section className="card flex flex-col gap-3" role="status">
          <h1 className="text-xl font-extrabold">Podívejte se do e-mailu</h1>
          <p className="text-sm">
            Pokud k adrese <b>{sentTo}</b> patří účet, poslali jsme na ni odkaz pro nové heslo. Platí jednu hodinu.
          </p>
        </section>
      ) : (
        <form onSubmit={submit} className="card flex flex-col gap-3">
          <h1 className="text-xl font-extrabold">Zapomenuté heslo</h1>
          <p className="text-muted text-sm">Pošleme vám odkaz, přes který si nastavíte nové.</p>
          <label>
            <span className="label">E-mail</span>
            <input name="email" type="email" required autoComplete="email" className="input" />
          </label>
          <FormError>{error}</FormError>
          <button disabled={pending} className="btn-primary">
            {pending ? "Posílám…" : "Poslat odkaz"}
          </button>
        </form>
      )}
      <Link href="/auth/sign-in" className="text-muted mt-4 text-center text-sm underline">
        Zpět na přihlášení
      </Link>
    </AuthFrame>
  );
}

/** Nové heslo z odkazu v e-mailu; bez platného tokenu nabídne nový odkaz. */
export function ResetPasswordForm({ token }: { token: string | null }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("again"))) {
      setError("Hesla se neshodují.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.resetPassword({ newPassword, token: token! });
      if (error) throw error;
      window.location.replace("/auth/sign-in?heslo=1");
    } catch (e) {
      setError(authErrorText(e));
      setPending(false);
    }
  }

  return (
    <AuthFrame>
      {token ? (
        <form onSubmit={submit} className="card flex flex-col gap-3">
          <h1 className="text-xl font-extrabold">Nové heslo</h1>
          <PasswordField name="password" label="Nové heslo (aspoň 8 znaků)" isNew />
          <PasswordField name="again" label="Nové heslo znovu" isNew />
          <FormError>{error}</FormError>
          <button disabled={pending} className="btn-primary">
            {pending ? "Ukládám…" : "Uložit heslo"}
          </button>
        </form>
      ) : (
        <section className="card" role="alert">
          <h1 className="text-xl font-extrabold">Odkaz už neplatí</h1>
          <p className="mt-2 text-sm">Odkaz platí jednu hodinu a jde použít jen jednou.</p>
        </section>
      )}
      <Link href="/auth/forgot-password" className="text-muted mt-4 text-center text-sm underline">
        Poslat nový odkaz
      </Link>
    </AuthFrame>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoLoginButtons } from "@/components/DemoLogin";
import { ResendVerification, verifiedUrl } from "@/components/ResendVerification";
import { AuthFrame, FormError, PasswordField } from "@/components/auth-ui";
import { authClient } from "@/lib/auth-client";
import { authErrorCode, authErrorText } from "@/lib/auth-errors";

type Props = {
  mode: "sign-in" | "sign-up";
  /** Hláška nad formulářem (e-mail potvrzený, heslo změněné). */
  notice?: string;
  noticeIsError?: boolean;
  /** Nabídnout i přihlášení přes Google. */
  google?: boolean;
};

export function AuthForm({ mode, notice, noticeIsError = false, google = false }: Props) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  /** E-mail, který čeká na potvrzení. */
  const [waiting, setWaiting] = useState<{ email: string; justSent: boolean } | null>(null);
  const signUp = mode === "sign-up";

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      if (signUp) {
        const { data, error } = await authClient.signUp.email({ email, password, name: String(form.get("name")), callbackURL: verifiedUrl() });
        if (error) throw error;
        // Bez tokenu účet čeká na potvrzení e-mailu.
        if (!data?.token) {
          setWaiting({ email, justSent: true });
          setPending(false);
          return;
        }
      } else {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) throw error;
      }
      window.location.replace("/");
    } catch (e) {
      if (authErrorCode(e) === "EMAIL_NOT_VERIFIED") setWaiting({ email, justSent: false });
      else setError(authErrorText(e));
      setPending(false);
    }
  }

  // Návrat musí vést na stránku jen pro přihlášené, tam proxy.ts dokončí přihlášení.
  async function continueWithGoogle() {
    setPending(true);
    setError("");
    try {
      const { origin } = window.location;
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${origin}/odlehci`,
        errorCallbackURL: `${origin}/auth/sign-in?google=1`,
      });
      if (error) throw error;
    } catch (e) {
      setError(authErrorText(e));
      setPending(false);
    }
  }

  if (waiting) {
    return (
      <AuthFrame>
        <section className="card flex flex-col gap-3" data-testid="verify-email">
          <h1 className="text-xl font-extrabold">{waiting.justSent ? "Poslali jsme vám e-mail" : "Potvrďte svůj e-mail"}</h1>
          <p className="text-sm">
            {waiting.justSent ? "Klikněte na odkaz ve zprávě pro" : "Účet začne fungovat po kliknutí na odkaz ve zprávě pro"} <b>{waiting.email}</b>.
          </p>
          <p className="text-muted text-sm">
            Nic nepřišlo? Podívejte se do spamu. Pokud už účet máte, zpráva nepřijde a stačí se přihlásit.
          </p>
          <ResendVerification email={waiting.email} />
          <Link href="/auth/sign-in" className="text-muted text-center text-sm underline" onClick={() => setWaiting(null)}>
            Zpět na přihlášení
          </Link>
        </section>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      {notice && (
        <p
          className={`mb-4 rounded-2xl p-4 text-sm font-semibold ${noticeIsError ? "bg-danger-soft text-danger" : "bg-basil-soft"}`}
          role={noticeIsError ? "alert" : "status"}
        >
          {notice}
        </p>
      )}
      <form onSubmit={submit} className="card flex flex-col gap-3">
        <h1 className="text-xl font-extrabold">{signUp ? "Založit účet" : "Přihlášení"}</h1>
        {signUp && (
          <label>
            <span className="label">Jméno</span>
            <input name="name" required maxLength={100} autoComplete="name" className="input" />
          </label>
        )}
        <label>
          <span className="label">E-mail</span>
          {/* Při přihlášení type=text: projde i jméno ukázkového účtu. */}
          <input
            name="email"
            type={signUp ? "email" : "text"}
            inputMode="email"
            required
            autoComplete={signUp ? "email" : "username"}
            autoCapitalize="none"
            className="input"
          />
        </label>
        <PasswordField name="password" label={signUp ? "Heslo (aspoň 8 znaků)" : "Heslo"} isNew={signUp} />
        <FormError>{error}</FormError>
        {signUp && (
          <p className="text-muted text-xs">
            Založením účtu souhlasíte s podmínkami testovacího provozu a se{" "}
            <Link href="/udaje" className="underline">
              zpracováním údajů
            </Link>
            .
          </p>
        )}
        <button disabled={pending} className="btn-primary mt-1">
          {pending ? "Moment…" : signUp ? "Založit účet" : "Přihlásit se"}
        </button>
        {google && (
          <button type="button" disabled={pending} className="btn-secondary" onClick={continueWithGoogle}>
            Pokračovat přes Google
          </button>
        )}
        {!signUp && (
          <Link href="/auth/forgot-password" className="text-muted text-center text-sm underline">
            Zapomněli jste heslo?
          </Link>
        )}
        <Link href={signUp ? "/auth/sign-in" : "/auth/sign-up"} className="text-muted text-center text-sm underline">
          {signUp ? "Už mám účet, přihlásit" : "Nemám účet, založit"}
        </Link>
      </form>
      {!signUp && (
        <section className="mt-4" aria-label="Ukázkový účet">
          <DemoLoginButtons />
        </section>
      )}
    </AuthFrame>
  );
}

"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account-public";

/** „Jen se podívat“: jedno kliknutí přihlásí do sdíleného ukázkového účtu (bez psaní hesla). */
export function DemoLoginButtons() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(login: string) {
    setPending(login);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_PASSWORD_INPUT });
      if (error) throw error;
      window.location.replace("/odlehci");
    } catch {
      setError("Ukázku se teď nepodařilo otevřít, zkuste to prosím znovu.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="demo-login">
      {DEMO_ACCOUNTS.map((a) => (
        <div key={a.login} className="flex flex-col gap-1">
          <button
            type="button"
            className="btn-secondary w-full"
            disabled={pending !== null}
            onClick={() => signIn(a.login)}
          >
            {pending === a.login ? "Otevírám ukázku…" : "Jen se podívat (ukázkový účet)"}
          </button>
        </div>
      ))}
      {error && (
        <p className="text-danger text-center text-sm font-semibold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_INPUT } from "@/lib/demo-account-public";

/** Tlačítka „Vyzkoušet jako …“: jedno kliknutí přihlásí do demo účtu dané role (bez psaní hesla). */
export function DemoLoginButtons({ compact = false }: { compact?: boolean }) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(login: string) {
    setPending(login);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_PASSWORD_INPUT });
      if (error) throw error;
      window.location.replace("/co-uvarim");
    } catch {
      setError("Demo se teď nepodařilo otevřít, zkuste to prosím znovu.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="demo-login">
      {DEMO_ACCOUNTS.map((a) => (
        <div key={a.login} className="flex flex-col gap-1">
          <button
            type="button"
            className={compact ? "btn-primary" : "btn-primary w-full"}
            disabled={pending !== null}
            onClick={() => signIn(a.login)}
          >
            {pending === a.login ? "Otevírám demo…" : `Vyzkoušet jako ${a.login}`}
          </button>
          {!compact && <p className="text-muted text-center text-xs">{a.sees}</p>}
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

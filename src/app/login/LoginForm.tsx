"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: "ok" | "error" } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const sb = getBrowserClient();
    if (!sb) return;
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      } else {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          router.replace(next);
          router.refresh();
        } else {
          setMsg({ text: "Účet založen. Potvrďte e-mail a pak se přihlaste.", kind: "ok" });
          setMode("login");
        }
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : "Něco se nepovedlo.";
      setMsg({
        text: /invalid login/i.test(m)
          ? "Špatný e-mail nebo heslo."
          : /already registered/i.test(m)
            ? "Tento e-mail už je zaregistrovaný."
            : m,
        kind: "error",
      });
    } finally {
      setBusy(false);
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

      {!isSupabaseConfigured ? (
        <div className="card text-center">
          <p className="font-bold">Demo režim</p>
          <p className="text-muted mt-1 text-sm">
            Supabase není nakonfigurované, data se ukládají jen v tomto prohlížeči.
          </p>
          <button className="btn-primary mt-4 w-full" onClick={() => router.replace("/")}>
            Pokračovat
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="card flex flex-col gap-3">
          <div className="bg-surface-2 grid grid-cols-2 rounded-full p-1 text-sm font-bold">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-full py-2 ${mode === m ? "bg-surface text-tomato shadow" : "text-muted"}`}
              >
                {m === "login" ? "Přihlásit" : "Registrovat"}
              </button>
            ))}
          </div>
          <label>
            <span className="label">E-mail</span>
            <input
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            <span className="label">Heslo</span>
            <input
              className="input"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {msg && (
            <p className={`text-sm font-semibold ${msg.kind === "ok" ? "text-basil" : "text-danger"}`} role="alert">
              {msg.text}
            </p>
          )}
          <button className="btn-primary mt-1" disabled={busy}>
            {busy ? "Moment…" : mode === "login" ? "Přihlásit se" : "Založit účet"}
          </button>
        </form>
      )}
    </main>
  );
}

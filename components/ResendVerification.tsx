"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorText } from "@/lib/auth-errors";

/** Kam se člověk vrátí z odkazu v potvrzovacím e-mailu. */
export const verifiedUrl = () => `${window.location.origin}/auth/sign-in?overeno=1`;

/** Pošle potvrzovací e-mail znovu. */
export function ResendVerification({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "pending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send() {
    setState("pending");
    setError("");
    try {
      const { error } = await authClient.sendVerificationEmail({ email, callbackURL: verifiedUrl() });
      if (error) throw error;
      setState("sent");
    } catch (e) {
      setError(authErrorText(e, "E-mail se nepodařilo poslat, zkuste to prosím za chvíli."));
      setState("idle");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className="btn-secondary" disabled={state !== "idle"} onClick={send}>
        {state === "sent" ? "Odesláno" : state === "pending" ? "Posílám…" : "Poslat e-mail znovu"}
      </button>
      {error && (
        <p className="text-danger text-sm font-semibold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

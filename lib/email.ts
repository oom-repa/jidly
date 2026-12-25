import type { AuthEmail } from "./auth-emails";

/** Odešle e-mail přes HTTP API Resendu. Vyhodí chybu, když se neodeslal (webhook pak Neon zopakuje). */
export async function sendEmail(to: string, mail: AuthEmail, idempotencyKey?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Chybí RESEND_API_KEY");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(4_000), // webhook má na odpověď pět sekund
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "Nutrimation <ucet@nutrimation.com>", to: [to], ...mail }),
  });
  if (!res.ok) throw new Error(`Resend: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
}

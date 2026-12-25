type Email = { subject: string; text: string; html?: string; headers?: Record<string, string> };

/** Doména má odesílání zapnuté v Cloudflare (Email Service → Email Sending). */
const ACCOUNT_FROM = { address: "ucet@nutrimation.com", name: "Nutrimation" };

/** Odešle e-mail přes Cloudflare Email Service. Vyhodí chybu, když ho Cloudflare nepřijal. */
export async function sendEmail(to: string, mail: Email, from = ACCOUNT_FROM) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_EMAIL_TOKEN: token } = process.env;
  if (!account || !token) throw new Error("Chybí CLOUDFLARE_ACCOUNT_ID nebo CLOUDFLARE_EMAIL_TOKEN");
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/email/sending/send`, {
    method: "POST",
    signal: AbortSignal.timeout(5_000), // webhook má na odpověď deset sekund
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, ...mail }),
  });
  if (!res.ok) throw new Error(`Cloudflare Email: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
}

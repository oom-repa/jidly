// České e-maily k účtu. Neon Auth pošle odkaz do našeho webhooku (událost send.magic_link) a my ho
// rozešleme vlastní šablonou. Čistý modul, testy v tests/auth-emails.test.ts.

export type AuthEmail = { subject: string; text: string; html: string };

const TEMPLATES = {
  "email-verification": {
    subject: "Potvrďte svůj e-mail",
    intro: "děkujeme za registraci v Nutrimation. Účet začne fungovat, jakmile potvrdíte svůj e-mail.",
    button: "Potvrdit e-mail",
    ignore: "Pokud jste se neregistrovali, zprávu prosím ignorujte.",
  },
  "forget-password": {
    subject: "Nové heslo do Nutrimation",
    intro: "požádali jste o nové heslo. Nastavíte si ho přes tento odkaz.",
    button: "Nastavit nové heslo",
    ignore: "Pokud jste o nové heslo nežádali, zprávu prosím ignorujte. Heslo zůstává beze změny.",
  },
} as const;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** E-mail pro daný typ odkazu; null = typ, který appka nepoužívá, nebo podezřelý odkaz. */
export function authEmail(linkType: string, linkUrl: string): AuthEmail | null {
  if (!Object.hasOwn(TEMPLATES, linkType) || !linkUrl.startsWith("https://")) return null;
  const t = TEMPLATES[linkType as keyof typeof TEMPLATES];
  const url = escapeHtml(linkUrl);
  const validity = "Odkaz platí jednu hodinu.";
  return {
    subject: t.subject,
    text: `Dobrý den,\n\n${t.intro}\n\n${t.button}: ${linkUrl}\n\n${validity} ${t.ignore}\n\nNutrimation`,
    html: `<!doctype html><html lang="cs"><body style="margin:0;padding:24px;background:#f5f8f6;font-family:Arial,sans-serif;color:#1c2b25">
<div style="max-width:480px;margin:0 auto;padding:24px;background:#fff;border-radius:16px">
<h1 style="margin:0 0 16px;font-size:20px">Nutrimation</h1>
<p>Dobrý den,</p><p>${t.intro}</p>
<p style="margin:24px 0"><a href="${url}" style="display:inline-block;padding:12px 20px;background:#1f7a5a;color:#fff;text-decoration:none;border-radius:999px;font-weight:bold">${t.button}</a></p>
<p style="font-size:13px;color:#5b6b64">${validity} ${t.ignore}</p>
</div></body></html>`,
  };
}

// Potvrzení zpětné vazby e-mailem. Čistý modul, testy v tests/feedback-confirm.test.ts.

/** Potvrzení na jednu adresu za 24 hodin. */
export const CONFIRM_DAILY_LIMIT = 100;

/** Odpovědi na support@ přesměrovává Cloudflare Email Routing. */
export const SUPPORT_FROM = { address: "support@nutrimation.com", name: "Nutrimation" };

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i;

/** E-mail z pole „Kdo jste“ („Jan, jan@example.cz“), nebo null. */
export function emailIn(author: string | null | undefined): string | null {
  return author?.match(EMAIL)?.[0].toLowerCase() ?? null;
}

/** Číslo issue z jeho adresy, nebo null. */
export function issueNumber(url: string | null): number | null {
  const n = Number(url?.match(/\/issues\/(\d+)$/)?.[1]);
  return n > 0 ? n : null;
}

/** Text hlášení v e-mailu záměrně není, jinak by šlo přes formulář rozesílat cizím lidem cokoliv. */
export function confirmationMail(number: number) {
  return {
    subject: `Vaši zpětnou vazbu jsme přijali (č. ${number})`,
    text: `Dobrý den,\n\nděkujeme za zpětnou vazbu k Nutrimation. Zařadili jsme ji pod číslem ${number} a budeme se jí věnovat.\n\nKdybyste chtěli něco doplnit, stačí odpovědět na tento e-mail.\n\nPodpora Nutrimation`,
    headers: { "Auto-Submitted": "auto-replied" },
  };
}

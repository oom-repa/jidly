/** Přihlášení přes Google: GOOGLE_LOGIN=1, až má Neon Auth vlastní klíče Googlu (sdílené jsou jen pro vývoj). */
export function isGoogleLogin(value = process.env.GOOGLE_LOGIN): boolean {
  return value === "1";
}

/** Hláška po nepovedeném návratu z Googlu (`error` doplňuje Neon Auth do adresy). */
export function googleErrorText(code: string): string {
  if (code === "account_not_linked") return "Účet s tímhle e-mailem už existuje. Přihlaste se heslem.";
  if (code === "access_denied") return "Přihlášení přes Google jste zrušili.";
  return "Přihlášení přes Google se nepovedlo. Zkuste to znovu, nebo použijte e-mail a heslo.";
}

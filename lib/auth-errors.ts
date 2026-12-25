// Chyby Neon Auth (Better Auth) česky. Čistý modul, testy v tests/auth-errors.test.ts.

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Špatný e-mail nebo heslo.",
  INVALID_PASSWORD: "Současné heslo nesedí.",
  INVALID_EMAIL: "Tohle nevypadá jako e-mail.",
  EMAIL_NOT_VERIFIED: "Nejdřív prosím potvrďte svůj e-mail.",
  USER_ALREADY_EXISTS: "Účet s tímhle e-mailem už existuje. Přihlaste se.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Účet s tímhle e-mailem už existuje. Přihlaste se.",
  PASSWORD_TOO_SHORT: "Heslo je moc krátké, potřebuje aspoň 8 znaků.",
  PASSWORD_TOO_LONG: "Heslo je moc dlouhé, vejde se nejvýš 128 znaků.",
  INVALID_TOKEN: "Odkaz už neplatí. Nechte si poslat nový.",
  EMAIL_ALREADY_VERIFIED: "E-mail už je potvrzený, můžete se přihlásit.",
};
/** Naše vlastní odpovědi z app/api/auth a webhooku mají hlášku rovnou česky. */
const OURS = ["SIGNUP_CLOSED", "TOO_MANY_REQUESTS", "DEMO_ACCOUNT"];

type Raw = { code?: unknown; message?: unknown; status?: unknown; error?: unknown } | null | undefined;

/** Původní kód Better Auth; klient @neon/auth ho schovává do `error`. */
export function authErrorCode(e: unknown): string {
  const raw = e as Raw;
  const inner = raw?.error && typeof raw.error === "object" ? (raw.error as Raw) : null;
  const code = String(inner?.code ?? raw?.code ?? "");
  return code === "email_not_confirmed" ? "EMAIL_NOT_VERIFIED" : code;
}

export function authErrorText(e: unknown, fallback = "Nepovedlo se to, zkuste to prosím znovu."): string {
  const raw = e as Raw;
  const inner = raw?.error && typeof raw.error === "object" ? (raw.error as Raw) : null;
  const code = authErrorCode(e);
  if (Object.hasOwn(MESSAGES, code)) return MESSAGES[code];
  const message = inner?.message ?? raw?.message;
  if (OURS.includes(code) && typeof message === "string" && message) return message;
  if (raw?.message === "Invalid email or password") return MESSAGES.INVALID_EMAIL_OR_PASSWORD;
  if (inner?.status === 429 || raw?.status === 429) return "Moc pokusů za sebou. Zkuste to prosím za chvíli.";
  return fallback;
}

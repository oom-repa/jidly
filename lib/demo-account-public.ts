/**
 * Demo účty – část bez tajemství, použitelná i v prohlížeči (tlačítka „Vyzkoušet jako …“, stránka O tomto demu).
 * Skutečná hesla odvozuje lib/demo-account.ts na serveru.
 */
export type DemoAccount = {
  /** Jméno, kterým se přihlašuje (a které je na tlačítku). */
  login: string;
  /** Další jména, která se přijmou místo `login`. */
  aliases: string[];
  email: string;
  name: string;
  role: string;
  /** Jedna věta: co role v demu uvidí. */
  sees: string;
};

/** Heslo, které se do demo účtů píše ručně. */
export const DEMO_PASSWORD_INPUT = "demo";

/** Appka má jeden typ uživatele (kdo vaří doma), takže i jeden demo účet. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    login: "kuchařka Jana",
    aliases: ["demo", "kucharka", "kuchařka"],
    email: "kucharka@jidly-demo.cz",
    name: "Jana (demo)",
    role: "Kuchařka",
    sees: "Odlehčené recepty s ušetřenými kaloriemi, statistiku úspor a nákupní seznam; navíc spíž, návrhy jídel a vaření nahlas.",
  },
];

/** Původní demo účet (heslo v env DEMO_PASSWORD, jen v produkci); záloha, kdyby nový nešel založit. */
export const LEGACY_DEMO_EMAIL = "demo@jidly-demo.cz";

export const DEMO_EMAILS = [...DEMO_ACCOUNTS.map((a) => a.email), LEGACY_DEMO_EMAIL];

export function isDemoEmail(email: string | null | undefined): boolean {
  return DEMO_EMAILS.includes(String(email ?? "").trim().toLowerCase());
}

function simplify(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Demo účet podle zadaného jména (bez ohledu na velikost písmen a diakritiku), jinak null. */
export function findDemoAccount(login: string): DemoAccount | null {
  const wanted = simplify(login);
  if (!wanted) return null;
  return DEMO_ACCOUNTS.find((a) => [a.login, ...a.aliases].some((n) => simplify(n) === wanted)) ?? null;
}


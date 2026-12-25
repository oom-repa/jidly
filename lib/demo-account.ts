import { createHash } from "node:crypto";

/**
 * Demo účty: na přihlašovací stránce tlačítko „Vyzkoušet jako …“, ručně jméno účtu (nebo `demo`) a heslo `demo`.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]) demo jméno přeloží
 * na e-mail a skutečné heslo. To se odvozuje z DATABASE_URL (stejně jako tajemství cookies), takže
 * nepotřebuje další env a je stejné v produkci i na preview. Účet zakládá scripts/demo-account.mjs při nasazení.
 */
export * from "./demo-account-public.ts";
import { DEMO_PASSWORD_INPUT, findDemoAccount, type DemoAccount } from "./demo-account-public.ts";

/** Skutečné heslo demo účtu, odvozené z tajemství (DATABASE_URL). */
export function demoPassword(email: string, secret: string | undefined): string {
  return createHash("sha256").update(`${secret ?? ""}:demo:${email}`).digest("base64url").slice(0, 32);
}

/** Demo jméno + heslo `demo` → demo účet se skutečným heslem; jinak null. */
export function resolveDemoLogin(
  login: string,
  password: string,
  secret: string | undefined,
): { account: DemoAccount; email: string; password: string } | null {
  if (!secret || password !== DEMO_PASSWORD_INPUT) return null;
  const account = findDemoAccount(login);
  if (!account) return null;
  return { account, email: account.email, password: demoPassword(account.email, secret) };
}

import { createHash } from "node:crypto";
import { createNeonAuth } from "@neon/auth/next/server";
import { connection } from "next/server";
import { findUser, type AppUser } from "./account";

// Tajemství pro cookies odvozujeme z DATABASE_URL, ať není potřeba další secret.
// Kdo zná DATABASE_URL, má stejně přístup ke všemu.
export function cookieSecret() {
  return createHash("sha256").update(`${process.env.DATABASE_URL}:cookie`).digest("base64");
}

let instance: ReturnType<typeof createNeonAuth> | undefined;

export function auth() {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: cookieSecret() },
  });
  return instance;
}

/**
 * Přihlášený uživatel, nebo null. Sezení se v cookie pamatuje pět minut, proto se účet ověří ještě v databázi:
 * smazaný účet z jiného zařízení nic nezapíše a potvrzený e-mail platí hned.
 */
export async function currentUser(): Promise<AppUser | null> {
  await connection(); // stránky se sezením se vždy renderují na požádání
  const { data } = await auth().getSession();
  return data?.user ? findUser(data.user.id) : null;
}

/** Přihlášený uživatel; jinak vyhodí chybu (pro server actions a API). */
export async function requireUser(): Promise<AppUser> {
  const user = await currentUser();
  if (!user) throw new Error("Nepřihlášený uživatel");
  return user;
}

/** Ověří heslo přihlášením přímo u Neon Auth (cookies prohlížeče se nemění). */
export async function checkPassword(email: string, password: string, origin: string): Promise<boolean> {
  const res = await fetch(`${process.env.NEON_AUTH_BASE_URL!.replace(/\/+$/, "")}/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.ok) return true;
  // 403 EMAIL_NOT_VERIFIED přijde až po správném hesle.
  const body = (await res.json().catch(() => null)) as { code?: string } | null;
  if (body?.code === "EMAIL_NOT_VERIFIED") return true;
  if (res.status >= 500 || res.status === 429) throw new Error(`Neon Auth: HTTP ${res.status}`);
  return false;
}

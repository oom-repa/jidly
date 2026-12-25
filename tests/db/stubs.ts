// Náhrady za lib/auth.ts, lib/llm/anthropic.ts, next/headers a next/server: kdo je přihlášený, určuje test.
import type { AppUser } from "../../lib/account.ts";

export const PASSWORD = "spravne-heslo";
let user: AppUser | null = null;
export const signInAs = (next: AppUser | null) => {
  user = next;
};

export const currentUser = async () => user;
export async function requireUser() {
  if (!user) throw new Error("Nepřihlášený uživatel");
  return user;
}
export const checkPassword = async (_email: string, password: string) => password === PASSWORD;

export const headers = async () => new Headers({ "x-forwarded-for": "192.0.2.1" });
export const cookies = async () => ({ get: () => undefined });

/** Práce odložená za odpověď; test si na ni počká přes `deferred`. */
export const deferred: Promise<unknown>[] = [];
export const after = (task: () => Promise<unknown>) => void deferred.push(task());

export const streamStructured = () => new Response("{}");

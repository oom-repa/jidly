import { auth, currentUser } from "@/lib/auth";
import { AUTH_LIMIT_MESSAGE, takeAuthSlot, type AuthHitKind } from "@/lib/auth-limit";
import { db } from "@/lib/db";
import { isDemoEmail, resolveDemoLogin } from "@/lib/demo-account";
import { SIGNUP_CLOSED_MESSAGE, isSignupClosed } from "@/lib/signup";

type Context = { params: Promise<{ path: string[] }> };

/** Jen to, co appka používá; ostatní cesty Neon Auth (organizace, kódy, správa) přes nás nevedou. */
const POST_PATHS: Record<string, AuthHitKind | null> = {
  "sign-in/email": "sign-in",
  "sign-up/email": "sign-up",
  "sign-out": null,
  "send-verification-email": "email",
  "request-password-reset": "email",
  "reset-password": "sign-in",
  "change-password": "sign-in",
};

const deny = (message: string, status: number, code: string) => Response.json({ message, code }, { status });

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const path = (await context.params).path.join("/");
  if (!Object.hasOwn(POST_PATHS, path)) return deny("Neznámá akce", 404, "NOT_FOUND");
  const kind = POST_PATHS[path];
  if (kind && !(await takeAuthSlot(db(), request.headers, kind))) return deny(AUTH_LIMIT_MESSAGE, 429, "TOO_MANY_REQUESTS");

  if (path === "sign-in/email") {
    const demo = await demoSignIn(request, context);
    if (demo) return demo;
  }
  if (path === "sign-up/email" && isSignupClosed()) return deny(SIGNUP_CLOSED_MESSAGE, 403, "SIGNUP_CLOSED");

  // Ukázkový účet je společný: heslo mu nikdo nezmění a na jeho adresu se nic neposílá.
  if (path === "sign-up/email" || path === "send-verification-email" || path === "request-password-reset") {
    const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
    if (isDemoEmail(String(body?.email ?? ""))) return deny("S ukázkovým účtem to nejde", 403, "DEMO_ACCOUNT");
  }
  if (path === "change-password" && isDemoEmail((await currentUser())?.email)) {
    return deny("S ukázkovým účtem to nejde", 403, "DEMO_ACCOUNT");
  }
  return auth().handler().POST(request, context);
}

/**
 * Přihlášení do demo účtu (jméno z lib/demo-account.ts, heslo `demo`): přeloží ho na e-mail a skutečné heslo.
 * Účet zakládá scripts/demo-account.mjs při nasazení. Vrací null, když nejde o demo přihlášení.
 */
async function demoSignIn(request: Request, context: Context): Promise<Response | null> {
  const body = (await request.clone().json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return null;
  const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DATABASE_URL);
  if (!login) return null;
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  const credentials = JSON.stringify({ ...body, email: login.email, password: login.password });
  const res = await auth().handler().POST(new Request(request.url, { method: "POST", headers, body: credentials }), context);
  if (!res.ok) console.error("Demo účet se nepodařilo přihlásit", res.status);
  return res;
}

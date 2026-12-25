import { auth, currentUser } from "@/lib/auth";
import { verifyDemoEmail } from "@/lib/account";
import { AUTH_LIMIT_MESSAGE, takeAuthSlot, type AuthHitKind } from "@/lib/auth-limit";
import { db } from "@/lib/db";
import { isDemoEmail, resolveDemoLogin } from "@/lib/demo-account";
import { isGoogleLogin } from "@/lib/google-login";
import { SIGNUP_CLOSED_MESSAGE, isSignupClosed } from "@/lib/signup";

type Context = { params: Promise<{ path: string[] }> };

/** Jen to, co appka používá; ostatní cesty Neon Auth (organizace, kódy, správa) přes nás nevedou. */
const POST_PATHS: Record<string, AuthHitKind | null> = {
  "sign-in/email": "sign-in",
  "sign-in/social": "sign-in",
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

  if (path === "sign-in/social" && !isGoogleLogin()) return deny("Neznámá akce", 404, "NOT_FOUND");
  if (path === "sign-in/email") {
    const demo = await demoSignIn(request);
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

function jsonRequest(request: Request, path: string, body: Record<string, unknown>) {
  const url = new URL(request.url);
  url.pathname = url.pathname.replace(/\/sign-in\/email$/, `/${path}`);
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  return new Request(url, { method: "POST", headers, body: JSON.stringify(body) });
}

const ctx = (path: string): Context => ({ params: Promise.resolve({ path: path.split("/") }) });

/**
 * Přihlášení do demo účtu (jméno z lib/demo-account.ts, heslo `demo`). Když účet ještě neexistuje, založí ho.
 * Demo účet nemá schránku, proto mu e-mail potvrdí server; dělá to až po ověření správného hesla.
 * Vrací null, když nejde o demo přihlášení.
 */
async function demoSignIn(request: Request): Promise<Response | null> {
  const body = (await request.clone().json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return null;
  const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DATABASE_URL);
  if (!login) return null;
  const handler = auth().handler();
  const credentials = { ...body, email: login.email, password: login.password };
  const signIn = async () => {
    const attempt = () => handler.POST(jsonRequest(request, "sign-in/email", credentials), ctx("sign-in/email"));
    let res = await attempt();
    const unverified = !res.ok && ((await res.clone().json().catch(() => null)) as { code?: string } | null)?.code === "EMAIL_NOT_VERIFIED";
    if (res.ok || unverified) await verifyDemoEmail(login.email);
    if (unverified) res = await attempt();
    return res;
  };

  const first = await signIn();
  if (first.ok || first.status >= 500) return first;
  const signUp = await handler.POST(
    jsonRequest(request, "sign-up/email", { email: login.email, password: login.password, name: login.account.name }),
    ctx("sign-up/email"),
  );
  const second = await signIn();
  if (!second.ok) console.error("Demo účet se nepodařilo přihlásit ani založit", signUp.status, second.status);
  return second;
}

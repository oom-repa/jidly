import { auth } from "@/lib/auth";
import { isEmailAllowed } from "@/lib/allowed-emails";
import { LEGACY_DEMO_EMAIL, resolveDemoLogin } from "@/lib/demo-account";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const pathname = new URL(request.url).pathname;
  // Registrace jen pro povolené e-maily (env ALLOWED_EMAILS); přihlášení beze změny.
  if (pathname.endsWith("/sign-up/email")) {
    const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
    if (!isEmailAllowed(String(body?.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  if (pathname.endsWith("/sign-in/email")) {
    const demo = await demoSignIn(request);
    if (demo) return demo;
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
 * Přihlášení do demo účtu (jméno z lib/demo-account.ts, heslo `demo`). Když účet ještě neexistuje,
 * založí ho (demo účty nepotřebují registraci). Záloha: původní účet s heslem z env DEMO_PASSWORD.
 * Vrací null, když nejde o demo přihlášení.
 */
async function demoSignIn(request: Request): Promise<Response | null> {
  const body = (await request.clone().json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return null;
  const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DATABASE_URL);
  if (!login) return null;
  const handler = auth().handler();
  const credentials = { ...body, email: login.email, password: login.password };

  const signIn = await handler.POST(jsonRequest(request, "sign-in/email", credentials), ctx("sign-in/email"));
  if (signIn.ok) return signIn;

  const signUp = await handler.POST(
    jsonRequest(request, "sign-up/email", { email: login.email, password: login.password, name: login.account.name }),
    ctx("sign-up/email"),
  );
  if (signUp.ok) {
    // Sign-up obvykle rovnou přihlásí; kdyby ne, přihlásíme se znovu.
    const again = await handler.POST(jsonRequest(request, "sign-in/email", credentials), ctx("sign-in/email"));
    return again.ok ? again : signUp;
  }

  const legacyPassword = process.env.DEMO_PASSWORD;
  if (legacyPassword) {
    return handler.POST(
      jsonRequest(request, "sign-in/email", { ...body, email: LEGACY_DEMO_EMAIL, password: legacyPassword }),
      ctx("sign-in/email"),
    );
  }
  console.error("Demo účet se nepodařilo přihlásit ani založit", signUp.status);
  return signIn;
}
